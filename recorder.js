import {
  CanvasSource, MediaStreamAudioTrackSource, Mp4OutputFormat, Output, Quality,
  StreamTarget, canEncodeAudio, canEncodeVideo
} from 'mediabunny';

const audioBitrate = 192000;
const noFrames = 'No frames captured. Try a longer take or a lower resolution.';

function avcSettings(width, height, fps) {
  const blocks = Math.ceil(width / 16) * Math.ceil(height / 16) * fps;
  const level = blocks <= 522240 ? '2a' : blocks <= 983040 ? '33' : '34';
  const mbps = blocks <= 522240 ? 25 : blocks <= 983040 ? 50 : 90;
  return {
    codec: 'avc', fullCodecString: 'avc1.6400' + level, bitrate: mbps * 1000000,
    latencyMode: 'quality', keyFrameInterval: 2
  };
}

function videoSettings(width, height, fps) {
  const {bitrate, ...options} = avcSettings(width, height, fps);
  // Fixed H.264 quality with a bitrate fallback for devices without QP control.
  const config = {...options, quality: new Quality({quantizer: 29, bitrate})};
  // Above 1080p some drivers disable acceleration if given an estimated
  // rate. Our exact 60/120 Hz sample timestamps already carry that timing.
  const rate = width * height <= 1920 * 1080 ? {frameRate: fps} : {};
  return {config, rate};
}

// The length is unknown at start. Write compressed media in browser-managed
// blobs instead of retaining a growing ArrayBuffer or reserving a fixed take.
function mp4File() {
  let parts = [], size = 0, ftypSize = 0, moov, indexOffset;
  const target = new StreamTarget(new WritableStream({
    write({position, data}) {
      if (position === size) {
        parts.push(new Blob([data]));
      } else {
        // The muxer patches the size in the media header on finalization.
        const old = new Blob(parts);
        parts = [old.slice(0, position), new Blob([data]), old.slice(position + data.length)];
      }
      size = Math.max(size, position + data.length);
    }
  }), {chunked: true, chunkSize: 4 * 1024 * 1024});
  const format = new Mp4OutputFormat({
    fastStart: false,
    onFtyp: data => { ftypSize = data.length; },
    onMoov: (data, pos) => { moov = data; indexOffset = pos; }
  });
  return {
    output: new Output({format, target}),
    blob() {
      const file = new Blob(parts, {type: 'video/mp4'});
      // Move just the seek index ahead of the media for fast playback.
      // Leave large files with 64-bit offsets in the muxer's original layout.
      if (file.size >= 2 ** 32 || !ftypSize || !moov || indexOffset + moov.length !== file.size ||
          !moveOffsets(moov, ftypSize, indexOffset)) return file;
      return new Blob([file.slice(0, ftypSize), moov, file.slice(ftypSize, indexOffset)], {type: file.type});
    }
  };
}

// Only walk the sample tables in our own flat MP4 output. Preserve the
// original blob whenever the muxer's box layout differs from this one.
function moveOffsets(moov, first, end) {
  const view = new DataView(moov.buffer, moov.byteOffset, moov.length);
  const path = ['moov', 'trak', 'mdia', 'minf', 'stbl', 'stco'];
  function visit(pos, limit, depth) {
    let found = false;
    while (pos < limit) {
      if (limit - pos < 8) return false;
      const size = view.getUint32(pos);
      if (size < 8 || size > limit - pos) return false;
      if (String.fromCharCode(...moov.subarray(pos + 4, pos + 8)) === path[depth]) {
        found = true;
        if (depth < path.length - 1) {
          if (!visit(pos + 8, pos + size, depth + 1)) return false;
        } else {
          if (size < 16 || size !== 16 + 4 * view.getUint32(pos + 12)) return false;
          for (let i = pos + 16; i < pos + size; i += 4) {
            const offset = view.getUint32(i);
            if (offset < first || offset >= end) return false;
            view.setUint32(i, offset + moov.length);
          }
        }
      }
      pos += size;
    }
    return found;
  }
  return visit(0, moov.length, 0);
}

function download(file, name) {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(file);
  link.download = 'Grand-Conservatory-' + name + (file.type.startsWith('video/mp4') ? '.mp4' : '.webm');
  link.hidden = true;
  document.body.appendChild(link);
  try { link.click(); }
  catch { /* The menu still offers the file if automatic downloads are blocked. */ }
  finally { link.remove(); }
  return {filename: link.download, url: link.href, created: performance.now()};
}

// The caller owns the stereo game mix. We stop only our canvas video tracks.
export function recorder(canvas, sound, ui) {
  const native = typeof VideoEncoder === 'function' && typeof VideoFrame === 'function' &&
                 typeof WritableStream === 'function';
  const legacy = typeof canvas.captureStream === 'function' && typeof MediaRecorder === 'function';
  const supported = native || legacy;
  const unsupported = 'This browser cannot record the scene. Try Chrome or Edge.';
  let active = null, lastDownload = null;

  // Warm the browser's capability cache while the game is idle. This only
  // checks support, without opening an encoder or starting the audio engine.
  async function preflight(fps = 60, width = canvas.width, height = canvas.height) {
    if (!native || !width || !height) return false;
    try {
      const {config, rate} = videoSettings(width, height, fps);
      const result = await VideoEncoder.isConfigSupported({
        codec: config.fullCodecString, width, height, framerate: rate.frameRate,
        latencyMode: config.latencyMode, bitrateMode: 'quantizer', avc: {format: 'avc'}
      });
      return result.supported;
    } catch { return false; }
  }

  function elapsed(take) {
    return take.start == null ? 0 : Math.max(0, Math.floor(((take.end ?? performance.now()) - take.start) / 1000));
  }

  function finish(take, state, message, url) {
    if (take !== active) return;
    active = null;
    clearInterval(take.timer);
    clearTimeout(take.watchdog);
    clearTimeout(take.delay);
    if (take.mp4 && take.mp4.output.state !== 'finalized') take.mp4.output.cancel().catch(() => {});
    for (const track of take.video?.getVideoTracks() || []) track.stop();
    ui(state, elapsed(take), message, url);
  }

  function deliver(take, file, partial = false) {
    if (active !== take) return;
    if (!file.size) return finish(take, 'error', noFrames);
    try {
      const next = download(file, take.name);
      // Keep the latest complete take for a manual download. Let an earlier
      // automatic download finish even if the user records again immediately.
      const expired = partial ? next : lastDownload;
      if (expired) {
        const delay = Math.max(0, expired.created + 60000 - performance.now());
        setTimeout(() => URL.revokeObjectURL(expired.url), delay);
      }
      if (partial) return finish(take, 'error', 'Recording ended early. Check Downloads for a partial clip.');
      lastDownload = next;
      finish(take, 'idle', next.filename, next.url);
    } catch {
      finish(take, 'error', 'The browser could not download this recording.');
    }
  }

  function started(take) {
    take.start = performance.now();
    if (take.stopRequested) stop();
  }

  function fallback(take) {
    if (active !== take || take.saving || take.video) return;
    if (take.mp4) {
      take.mp4.output.cancel().catch(() => {});
      take.mp4 = null;
    }
    if (!legacy) return finish(take, 'error', unsupported);
    try {
      take.video = canvas.captureStream(60);
      const picture = take.video.getVideoTracks()[0];
      const stream = new MediaStream(take.audio ? [picture, take.audio] : [picture]);
      const aac = take.audio ? ',mp4a.40.2' : '';
      const opus = take.audio ? ',opus' : '';
      const settings = avcSettings(canvas.width, canvas.height, 60);
      const formats = [
        'video/mp4;codecs=' + settings.fullCodecString + aac,
        'video/mp4;codecs=avc1' + aac,
        'video/webm;codecs=vp9' + opus,
        'video/webm;codecs=vp8' + opus,
        'video/webm'
      ].filter(type => !MediaRecorder.isTypeSupported || MediaRecorder.isTypeSupported(type));
      function open() {
        while (formats.length) {
          const mimeType = formats.shift();
          try {
            const encoder = take.encoder = new MediaRecorder(stream, {
              mimeType, videoBitsPerSecond: settings.bitrate, audioBitsPerSecond: audioBitrate
            });
            const chunks = [];
            let failed = false;
            encoder.ondataavailable = event => { if (event.data.size) chunks.push(event.data); };
            encoder.onerror = () => { failed = true; };
            encoder.onstop = () => {
              if (take !== active || encoder !== take.encoder) return;
              if (failed && !chunks.length && !take.saving && formats.length && elapsed(take) < 2) return open();
              const type = (encoder.mimeType || mimeType).split(';')[0];
              deliver(take, new Blob(chunks, {type}), failed);
            };
            // Short forced chunks can truncate the final AAC fragment.
            encoder.start();
            started(take);
            ui('recording', 0, 'Compatibility · up to 60 fps');
            return;
          } catch { /* The next format may still be available. */ }
        }
        finish(take, 'error', 'No video encoder available. Try a lower resolution.');
      }
      open();
    } catch {
      finish(take, 'error', 'Could not capture this canvas. Try Chrome or Edge.');
    }
  }

  function failed(take, mp4) {
    if (active !== take || take.mp4 !== mp4) return;
    if (!take.saving && elapsed(take) < 2 && (!mp4.encoded || (take.audio && !mp4.heard))) {
      fallback(take);
    } else {
      finish(take, 'error', 'Recording failed. Try 1080p at 60 fps.');
    }
  }

  async function prepare(take) {
    const {width, height} = canvas;
    const {config, rate} = videoSettings(width, height, take.fps);
    const [videoOK, audioOK] = await Promise.all([
      canEncodeVideo('avc', {...config, width, height, ...rate}),
      !take.audio || canEncodeAudio('aac', {
        sampleRate: take.audio.getSettings().sampleRate || 48000,
        numberOfChannels: 2, bitrate: audioBitrate
      })
    ]);
    if (active !== take || take.saving) return;
    if (!videoOK || !audioOK) return fallback(take);
    const mp4 = take.mp4 = mp4File();
    mp4.encoded = 0;
    // A few pending snapshots absorb encoder startup and brief GPU stalls.
    // Constrain this queue to ~128 MiB of raw frames even on high-DPI screens.
    mp4.limit = Math.max(1, Math.min(12, Math.floor(32 * 1024 * 1024 / (width * height))));
    mp4.pending = new Set();
    mp4.picture = new CanvasSource(canvas, {
      ...config,
      onEncodedPacket() { mp4.encoded++; }
    });
    mp4.output.addVideoTrack(mp4.picture, rate);
    if (take.audio) {
      mp4.mix = new MediaStreamAudioTrackSource(take.audio, {
        codec: 'aac', bitrate: audioBitrate,
        transform: {process(sample) { mp4.audioReady = true; return sample; }},
        onEncodedPacket() { mp4.heard = true; }
      }, {timestampBase: 'zero'});
      mp4.mix.errorPromise.catch(() => failed(take, mp4));
      mp4.mix.pause();
      mp4.output.addAudioTrack(mp4.mix);
    }
    await mp4.output.start();
    mp4.ready = true;
  }

  // Called immediately after rendering. CanvasSource snapshots synchronously,
  // before WebGL can discard the drawing buffer. Skip draws on overload
  // without duplicating old pictures or slowing down the game.
  function frame(nowMs = performance.now()) {
    const take = active, mp4 = take?.mp4;
    if (!mp4?.ready || mp4.pending.size >= mp4.limit || take.saving) return;
    if (mp4.first == null) {
      // Give the live mix a chance to send its first sample before the
      // high-resolution video encoder starts up. A muted device cannot block us.
      if (mp4.mix && !mp4.audioReady) {
        mp4.mix.resume();
        mp4.wait ??= nowMs;
        if (nowMs - mp4.wait < 180) return;
      }
      mp4.first = nowMs;
      started(take);
    }
    const tick = Math.round((nowMs - mp4.first) * take.fps / 1000);
    if (tick <= take.last) return;
    take.last = tick;
    try {
      const snapshot = mp4.picture.add(tick / take.fps, 1 / take.fps);
      mp4.pending.add(snapshot);
      snapshot.then(() => mp4.pending.delete(snapshot), () => failed(take, mp4));
    } catch { failed(take, mp4); }
  }

  function start({fps = 60} = {}) {
    if (!supported) return ui('unsupported', 0, unsupported);
    const now = new Date();
    const name = new Date(now.getTime() - now.getTimezoneOffset() * 60000)
      .toISOString().slice(0, 19).replace(/[T:]/g, '-');
    const take = active = {name, fps: fps === 120 ? 120 : 60, last: -1};
    // Resume Web Audio synchronously inside the user gesture.
    try { take.audio = sound.capture?.()?.getAudioTracks().find(t => t.readyState === 'live'); }
    catch { /* Video-only capture still works without Web Audio. */ }
    let last = 0;
    take.timer = setInterval(() => {
      const seconds = elapsed(take);
      if (take !== active || take.saving || seconds === last) return;
      last = seconds;
      const rate = Math.min(take.fps, Math.round((take.mp4?.encoded || 0) * 1000 / (performance.now() - take.start)));
      ui('recording', seconds, take.video ? 'Compatibility · up to 60 fps' : rate + ' fps');
    }, 200);
    ui('recording', 0, take.fps + ' fps target');
    if (native) prepare(take).catch(() => fallback(take));
    else fallback(take);
  }

  async function save(take) {
    if (take !== active || take.saving) return;
    take.saving = true;
    take.end = performance.now();
    clearInterval(take.timer);
    ui('saving', elapsed(take));
    take.watchdog = setTimeout(() => {
      finish(take, 'error', 'The browser could not finish saving this recording.');
    }, 30000);
    try {
      if (take.encoder) {
        if (take.encoder.state !== 'inactive') take.encoder.stop();
        return;
      }
      if (take.last < 0) return finish(take, 'error', noFrames);
      const mp4 = take.mp4;
      mp4.mix?.pause();
      await Promise.all(mp4.pending);
      await mp4.output.finalize();
      if (!mp4.encoded) return finish(take, 'error', noFrames);
      deliver(take, mp4.blob());
    } catch {
      finish(take, 'error', 'Recording could not be saved. Try a lower resolution.');
    }
  }

  function stop() {
    const take = active;
    if (!take || take.saving) return;
    // Even an immediate double tap needs a real frame and an AAC packet.
    take.stopRequested = true;
    clearTimeout(take.delay);
    const wait = take.start == null ? 1500 : 180 - (performance.now() - take.start);
    if (wait > 0) take.delay = setTimeout(() => save(take), wait);
    else save(take);
  }

  if (!supported) ui('unsupported', 0, unsupported);
  return {
    supported, stop, frame, preflight,
    toggle(options) { if (active) stop(); else start(options); },
    busy() { return active !== null; },
    recording() { return !!active && !active.saving; }
  };
}
