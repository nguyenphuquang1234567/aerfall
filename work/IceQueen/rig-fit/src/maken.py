from pathlib import Path
s=Path('src/m.py').read_text()
s=s.replace("for side,sign in [('Left',1),('Right',-1)]:","""# A parent tail exactly on the child pivot makes some FBX readers silently lock the child's keyed translations.
# A tiny roll-independent rest tilt preserves every pivot and the translation channels.
for parent in [f'Hair{i}.{j}' for i in range(7) for j in range(1,4)]+[side+f'Sleeve{j}' for side in ['Left','Right'] for j in range(1,4)]:
 b=E[parent];b.tail.x+=.00175 if b.head.x>=0 else -.00175
for side,sign in [('Left',1),('Right',-1)]:""")
s=s.replace("(h-607)/41","(h-615)/51")
Path("src/refine.py").write_text(s)
