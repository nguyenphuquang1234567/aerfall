from base import *
import subprocess
def send(name,prompt,refs,ratio="1:1",size="2K"):
    d=P/'jobs'
    spec=dict(name=name,refs=[os.path.relpath(P/r,d) for r in refs],ratio=ratio,size=size,prompt=prompt)
    job=d/(name+'.json')
    if job.exists():assert json.loads(job.read_text())==spec
    report(job,spec)
    subprocess.run(['node',str(P/'src/gemini.mjs'),str(job)],check=True)
def face():
    send('face',"""Color this exact head mesh in place as the unlit base-color layer for an exquisite cel-painted Japanese anime game character. This is a projection plate for the first image, so do NOT move, reshape, simplify, or resize the head, eyes, ears or features. Keep this EXACT frontal camera, equal margins, position and solid slate grey background. No hair, headgear, eyelashes outside of the existing shapes, no new object, no costume, no text or frame. Fill the entire scalp and forehead with clean warm pale porcelain skin, with a delicate blush over both cheeks, a whisper of peach at the ears, no bangs or cast shadows. Use the sculpted upper eyelashes exactly, each precise flared tip and the thin lower lashes in deep midnight plum with just a hint of warm cranberry at the outer corners. Delicate upper lid creases. Pearl lavender-gray slender brows exactly as modeled. Sclera cool ivory, both irises of equal size, iris disks precisely registered inside their existing raised borders. Beautiful deep indigo limbal rings, graduated royal periwinkle into glacial ice cyan and pale blue-white lower crescents, navy vertically faceted diamond pupils in the embossed diamond locations, one large luminous white catchlight at upper left in both irises and tiny crystalline reflection accents. Matching symmetrical eyes with a serene direct gaze. Tiny soft peach nose tick, fine muted berry-pink closed mouth along the modeled lip line with a small lower-lip highlight. Keep neutral composed expression. Masterful fine tapered linework, graceful gradients and crisp intentional cel accents, premium delicate polished anime style. Very clean. Remove clay shading, gray smudges, 3D metallic highlights or dark outer head contour. No directional lighting. Return exactly this one fully colored front view on its original gray canvas, no zoom.""",['input/Head-clay.png'])
if __name__=='__main__':face()
