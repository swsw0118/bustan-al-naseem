"""Blender geometry source. Run via Blender --background --python carve.py.
The relief and vase use the Y-up convention of the scene. No edits to the
artist's objects, context, output settings or active collection are needed.
"""
from math import sin,cos,pi,sqrt
import bpy,bmesh,struct,os
from mathutils import Vector

def emit(name,verts,faces,tone,bevel=0.):
    mesh=bpy.data.meshes.new('Bustan.'+name)
    try:
        mesh.from_pydata(verts,[],faces)
        mesh.update()
        shade=mesh.attributes.new('patina','FLOAT','POINT')
        for i,q in enumerate(tone):
            shade.data[i].value=q
        bm=bmesh.new()
        bm.from_mesh(mesh)
        if bevel:
            # Break only the hard arrises of the lip, rings, foot and neck.
            bm.normal_update()
            ridges=[edge for edge in bm.edges if edge.is_manifold and edge.calc_face_angle()>.46]
            bmesh.ops.bevel(bm, geom=ridges, offset=bevel,segments=2,affect='EDGES',profile=.56,clamp_overlap=True)
        for poly in bm.faces:
            poly.smooth=True
        bmesh.ops.triangulate(bm, faces=list(bm.faces),quad_method='BEAUTY')
        bm.normal_update()
        bm.to_mesh(mesh)
        bm.free()
        mesh.update()
        shade=mesh.attributes['patina']
        # Compact, indexed fixed-point stream, one time decode in the browser.
        def q(v):return min(32767,max(-32767,round(v*32767)))
        with open(os.path.join(os.path.dirname(os.path.abspath(__file__)),name+'.bin'),'wb') as fd:
            fd.write(struct.pack('<II',len(mesh.vertices),len(mesh.polygons)*3))
            for v in mesh.vertices:
                fd.write(struct.pack('<7h',*[q(a/2.) for a in v.co],*[q(n) for n in v.normal],q(shade.data[v.index].value)))
            for tri in mesh.polygons:
                fd.write(struct.pack('<HHH',*tri.vertices))
        print(name,len(mesh.vertices),'vertices',len(mesh.polygons),'faces')
    finally:
        bpy.data.meshes.remove(mesh)

def acanthus():
    verts,faces,shade=[],[],[]
    # Leaves in two interleaved ranks with deeply cut sinuses and curled tips.
    for layer in range(2):
        n=12
        rows,cols=(19,8) if not layer else (13,6)
        widths=([.44,.52,.7,.89,.66,.35,.74,1.,.94,.51,.35,.77,.88,.74,.33,.47,.53,.39,.22,.026] if not layer
                else [.29,.47,.67,.49,.32,.69,1.,.84,.41,.28,.6,.56,.27,.017])
        for i in range(n):
            start=len(verts)
            for j in range(rows+1):
                t=j/rows
                w=widths[j]
                for k in range(cols+1):
                    u=k*2/cols-1
                    ang=(i+layer*.5)*2*pi/n+u*w*(.214 if not layer else .241)
                    height=-1.247+t*(.78 if not layer else .52)
                    radial=.927+.355*t**1.47+.093*t**4
                    if layer:
                        radial=.956+.176*t+.126*t**4
                    rib=.019*cos(u*pi*2.26)+.041*(1-abs(u))**4-.035*u*u
                    radial+=w*height**2*.004+w*min(1.,t*3)*rib
                    height+=abs(u)*w*.082
                    # Everted edge of the leaf bending back over the calyx.
                    if t>.803:
                        f=(t-.803)/.197
                        height-=.138*f*f
                        radial+=.049*sin(pi*f*.91)
                    verts.append((sin(ang)*radial,height,cos(ang)*radial))
                    shade.append(.68+.23*t+rib*1.37-.062*abs(u))
                    if j<rows and k<cols:
                        a=start+j*(cols+1)+k
                        faces.append((a,a+1,a+cols+2,a+cols+1))
    emit('acanthus',verts,faces,shade)

def krater():
    profile=[(.002,0),(.244,0),(.273,.022),(.276,.04),(.272,.069),(.25,.081),(.233,.11),(.247,.151),
             (.304,.216),(.316,.229),(.319,.247),(.334,.27),(.364,.326),(.391,.407),(.403,.478),(.406,.547),
             (.398,.623),(.389,.659),(.39,.674),(.392,.693),(.382,.705),(.37,.73),(.361,.75),(.337,.776),
             (.288,.819),(.249,.858),(.236,.894),(.235,.916),(.244,.929),(.244,.941),(.234,.95),(.237,.972),
             (.266,.984),(.272,1.013),(.265,1.038),(.254,1.045),(.212,1.045),(.199,1.016),(.197,.92),(.002,.91)]
    n=96
    verts,faces,shade=[],[],[]
    for j,(r,h) in enumerate(profile):
        for i in range(n):
            a=i*2*pi/n
            t=max(0,min(1,(h-.247)/.422))
            # Shallow chased fluting with taper towards the two bands of slip.
            k=sin(pi*t)**.61*(.5-.5*cos(a*16))**1.73
            rho=r-.014*k
            verts.append((rho*sin(a),h,rho*cos(a)))
            shade.append(.978-.304*k-.28*(h<.005 or j>36))
            if j<len(profile)-1:
                p=j*n+i;q=j*n+(i+1)%n
                faces.append((p,q,q+n,p+n))
    emit('krater',verts,faces,shade,.0032)
acanthus()
krater()
