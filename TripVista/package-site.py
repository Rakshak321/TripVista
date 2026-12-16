from pathlib import Path
import base64, json, zipfile
photos = {p.stem.split('-')[0]:'data:image/webp;base64,'+base64.b64encode(p.read_bytes()).decode() for p in Path('public').glob('*-1600.webp')}
assets = Path('portable/assets')
js, = assets.glob('*.js')
css, = assets.glob('*.css')
html = Path('index.html').read_text(encoding='utf-8')
styles = css.read_text(encoding='utf-8')
for old, new in {
 '-moz-appearance:textfield':'appearance:textfield;-moz-appearance:textfield',
 'vertical-align:middle;display:block':'display:block',
 '-webkit-transform-origin:0 0':'transform-origin:0 0;-webkit-transform-origin:0 0',
 '-moz-user-select:none':'user-select:none;-moz-user-select:none',
 '-ms-zoom:1':'zoom:1;-ms-zoom:1',
}.items():
 styles = styles.replace(old, new)
script = js.read_text(encoding='utf-8').replace('</script','<\\/script')
html = html.replace('<script type="module" src="/main.jsx"></script>','<style>'+styles+'</style><script>window.tripPhotos='+json.dumps(photos)+'</script><script type="module">'+script+'</script>')
for target in ['dist/TripVista.html','TripVista.html']:
 Path(target).write_text(html,encoding='utf-8')
with zipfile.ZipFile('dist/TripVista.zip','w',zipfile.ZIP_DEFLATED) as z:
 for pattern in ['*.js','*.jsx','*.css','*.mjs','*.json','*.html','*.md','*.py','.env.example','public/**/*','src/**/*']:
  for f in Path('.').glob(pattern):
   if f.is_file() and f.name!='preview-check.mjs': z.write(f,'TripVista/'+str(f))
