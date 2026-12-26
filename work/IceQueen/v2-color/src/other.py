from paintjob import *
def expose(m,sub):
 x,z,d=m.center.T
 h=1282-z
 if sub=='side' or sub=='angles':return ~((abs(x)>141)&(h<415)|(abs(x)>225)&(h<663))
 if sub=='sleeve':return ((x>143)&(h<415)|(x>225)&(h<663))
 return np.ones(len(x),bool)
def work(sub):
 if sub=='sleeve':
    cs=[view("Body",1100,y,p,475,(357,867,-22)) for y,p in [(2,53),(165,35),(-20,-45),(76,-18)]]
    cols=2
 elif sub=='side':
    cs=[view('Body',1872,y,0,1163,(0,531,-80),.5) for y in [90,-90]]
    cols=2
 elif sub=='angles':
    cs=[view('Body',1140,y,0,843,(0,665,-22)) for y in [46,-46,135,-135]]
    cols=2
 else:cs,cols=plan(sub,1160)
 m=Mesh(cs[0].name)
 d=P/'input'
 layout=[]
 for c in cs:
    layout.append(clay(m,c,None,expose(m,sub)))
 sheet=np.vstack([np.hstack(layout[i:i+cols]) for i in range(0,len(layout),cols)])
 write(d/(sub+'-clay.png'),sheet)
 report(d/(sub+'.json'),[c.dump() for c in cs])
def run(sub):
 styles="""Repaint the exact grayscale 3D sculpt in image 1 as a locked projection albedo. One sheet. Image 1 is the only geometric truth. The first image is an isolated part rendering of a fantasy anime RPG costume intended for texture painting. Paint every gray surface in place. You MUST keep the silhouettes, proportions, front and rear, poses, margins, all the positions, gray background #666F7F and negative spaces EXACTLY pixel for pixel. Image 2 is the same mesh in color from other angles for palette, pattern and material continuity ONLY. Do not copy its layout. No head or hair or background objects. No other geometry. All surfaces are pristine. Beautiful intentional cel-shading, premium hand-painted animated feature quality, fine tapered accents. No shadows, noise, outlines on the exterior, border, dividers, text or reflections. """
 sect={'side':"Two full-height opposite PROFILE views side by side. Left panel is seen from her anatomical LEFT, right panel from her anatomical RIGHT. The two arms and bell sleeves are hidden for baking, leave those openings exactly as in image 1. Never draw arms or sleeves. The exposed upper leg on her anatomical LEFT and white thigh-high stocking on her anatomical RIGHT are as shown in the color sample. Return only these two side views on ONE SQUARE sheet.",'angles':"Exactly four orthographic three-quarter views in the square 2x2 arrangement shown. The arms and bell sleeves are HIDDEN intentionally. Do not draw them. Paint the dress, belts, bodice, garters, boots and train in these exact crops. Maintain rear panel shapes and clean gold piping. Draw no additional details.",'sleeve':"A 2x2 square grid of the SINGLE bell sleeve and arm in four foreshortened views, cut off at shoulder. Precisely follow the mesh. White with cool light violet cel folds, individual raised pale champagne gold appliques with subtle dark indigo edge, indigo inside lining, crystal sapphire drops, navy wrist fingerless glove and delicate pale porcelain fingers. NO body or second arm, return this identical layout as in first image.",'crown':"Retouch only hair and the existing snow crystal. The same fringe and crown only in four views in a single square 2x2 layout, preserve exactly the crops, the hollow fringe and the small negative spaces. Where the face would be is the softly tinted lavender inside of the hair. Absolutely NO face, eyes, ears, skin, no additional parts, no body. Keep dark blue ribbon, luminous crystalline cyan snowflake clip at one temple only. Soft pearl silver-lavender, graceful hair sheen, tapered silvery highlight groupings and slender clear strands following existing locks only. Match the exact color distribution of the second image, without harsh spotlights or dark gray undersides.",'insides':"Only the hair. Exactly four angles on one square 2x2 sheet, very clean pale icy wisteria hair with softly graded cel reflections and ivory pearly ridge lights, periwinkle shadow inside hair. Match each large lock. No individual detached fibers, no face, no skin."}
 desc='' if sub in ['crown','insides','sleeve'] else dress
 ref='locks' if sub in ['crown','insides'] else 'key'
 send(sub,styles+desc+sect[sub],['input/'+sub+'-clay.png','jobs/'+ref+'.jpg'],size='2K' if sub=='side' else '4K')
if __name__=='__main__':
 for name in sys.argv[2:]:
    if sys.argv[1]=='input':work(name)
    elif sys.argv[1]=='send':run(name)
