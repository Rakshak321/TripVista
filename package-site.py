from pathlib import Path
import base64, json, zipfile
photos = {p.stem.split('-')[0]:'data:image/webp;base64,'+base64.b64encode(p.read_bytes()).decode() for p in Path('public').glob('*-1600.webp')}
assets = Path('portable/assets')
js, = assets.glob('*.js')
css, = assets.glob('*.css')
html = Path('index.html').read_text(encoding='utf-8')
script = js.read_text(encoding='utf-8').replace('</script','<\\/script')
html = html.replace('<script type="module" src="/main.jsx"></script>','<style>'+css.read_text(encoding='utf-8')+'</style><script>window.tripPhotos='+json.dumps(photos)+'</script><script type="module">'+script+'</script>')
for target in ['dist/TripVista.html','TripVista.html']:
 Path(target).write_text(html,encoding='utf-8')
with zipfile.ZipFile('dist/TripVista.zip','w',zipfile.ZIP_DEFLATED) as z:
 for pattern in ['*.js','*.jsx','*.css','*.mjs','*.json','*.html','*.md','*.py','public/**/*','src/**/*']:
  for f in Path('.').glob(pattern):
   if f.is_file() and f.name!='preview-check.mjs': z.write(f,'TripVista/'+str(f))
