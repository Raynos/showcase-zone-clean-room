from pathlib import Path
import json, markdown, shutil, re, html, posixpath, hashlib, io, subprocess
from PIL import Image
root=Path(__file__).resolve().parents[2]
site=root/'sites/cratefall-lookbook/dist'
out=site/'foundry'
for name in ['sources','targets','revisions','captures']:
 (out/name).mkdir(parents=True,exist_ok=True)
rows=json.loads((root/'docs/highland/frames.json').read_text())
def media(path):
 # the one-view media stills became -p/-l/-d takes after 8aab767; read the originals from there
 if (root/path).is_file():return (root/path).read_bytes()
 return subprocess.run(['git','-C',str(root),'show','8aab767:'+path],check=True,capture_output=True).stdout
for row in rows:
 key=row['key']
 target=root/f'docs/highland/targets/{key}.webp'
 row['target']=target.is_file()
 if row['target']:shutil.copy2(target,out/'targets'/target.name)
 revision=root/f'docs/highland/revisions/{key}.webp'
 row['revision']=revision.is_file()
 if revision.is_file():shutil.copy2(revision,out/'revisions'/revision.name)
 dest=out/'sources'/(key+'.webp')
 if not dest.exists():
  with Image.open(io.BytesIO(media(row['source']))) as im:
   im.thumbnail((900,900));im.save(dest,quality=78)
version=re.search(r'const VERSION = "([^"]+)"',(site/'play/sw.js').read_text())[1]
def pin_play(shell):
 return re.sub(r'href="((?:\.\./)?play\.html)(?:\?build=[a-f0-9]+)?"',lambda m:'href="'+m[1]+'?build='+version+'"',shell)
home=site/'index.html'
home.write_text(pin_play(home.read_text()))
game_entry=(site/'play/index.html').read_text()
(site/'play.html').write_text(game_entry.replace('<head>', '<head><base href="./play/">', 1))
(out/'captures/town-before.jpg').write_bytes(media('docs/media/golden/now/03-town-square-morning.jpg'))
for baseline in sorted((root/'docs/highland/previous').glob('*.jpg')):
 shutil.copy2(baseline,out/'captures'/('previous-'+baseline.name))
(out/'captures/odell-original.jpg').write_bytes(media('docs/media/golden/now/05-dialogue-closeup.jpg'))
for clip in (root/'docs/highland/film').glob('workshop-drive.*'):
 shutil.copy2(clip,out/'captures'/clip.name)
shutil.copy2(root/'docs/highland/expedition.jpg',out/'captures/expedition.jpg')
caps=[]
for cap in sorted((root/'docs/highland/captures').glob('*.jpg')):
 shutil.copy2(cap,out/'captures'/cap.name)
 caps.append(dict(file=cap.name,name=re.sub(r'^\d+-','',cap.stem).replace('-',' ').capitalize()))
(out/'registry.json').write_text(json.dumps(dict(frames=rows,captures=caps),separators=(',',':')))
docs={'HIGHLAND-FOUNDRY.md':'plan.html','HIGHLAND-GAMES.md':'games.html','HIGHLAND-RESEARCH.md':'techniques.html','ROUND-2-PLAN.md':'gameplay.html','highland/PLAYTEST.md':'expedition.html'}
for filename,slug in docs.items():
 source=root/'docs'/filename
 content=markdown.markdown(source.read_text(),extensions=['tables','sane_lists'])
 def link(m):
  href=m[1]
  if href.startswith(('http','#')):return m[0]
  if href in docs:href=docs[href]
  elif href in ('expedition.jpg','./expedition.jpg'):href='captures/expedition.jpg'
  elif href in ['media','highland/captures']:href='./#frames'
  else:href='https://github.com/Raynos/showcase-zone-clean-room/blob/7b216f4/'+posixpath.normpath(posixpath.dirname('docs/'+filename)+'/'+href)
  return 'href="'+html.escape(href,quote=True)+'"'
 content=content.replace('src="expedition.jpg"', 'src="captures/expedition.jpg"')
 content=re.sub(r'href="([^"]+)"',link,content).replace('<table>','<div class="table"><table>').replace('</table>','</table></div>')
 title=re.search(r'<h1>(.+?)</h1>',content)[1]
 (out/slug).write_text('<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+title+'</title><link rel="stylesheet" href="foundry.css"><header><a href="./">← Highland Foundry</a><nav><a href="plan.html">Plan</a><a href="games.html">Game studies</a><a href="techniques.html">Procedural art</a><a class="button" href="../play.html">Play ↗</a></nav></header><main class="paper">'+content+'</main></html>')
print(sum(r['target'] for r in rows),'generated across',len(rows),'frames;',len(caps),'captures')

# The review can be open during a deploy. Pin its script, registry and capture URLs together.
digest=hashlib.sha256()
for file in [out/'registry.json',out/'review.js',out/'foundry.css',*sorted((out/'captures').glob('*'))]:
 digest.update(file.read_bytes())
stamp=digest.hexdigest()[:12]
index=out/'index.html'
shell=re.sub(r'(review\.js|foundry\.css|captures/instrument-court\.jpg|captures/workshop-drive\.(?:jpg|mp4))(?:\?v=[a-f0-9]+)?', lambda m: m[1]+'?v='+stamp,index.read_text())
index.write_text(pin_play(shell))
for slug in docs.values():
 article=out/slug
 article.write_text(pin_play(article.read_text()))
