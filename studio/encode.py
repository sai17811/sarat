"""Encode the Cycles stills and the 37-frame traveller sequence after rendering."""
from pathlib import Path
import subprocess
from PIL import Image, ImageFilter

ROOT=Path(__file__).resolve().parents[1]
media=ROOT/'public/cinema/v1'
def clean(name):
    image=Image.open('/tmp/'+name+'.png').convert('RGB')
    # Median denoising of Monte Carlo speckle, preserving upholstery edges.
    return Image.blend(image.filter(ImageFilter.MedianFilter(3)),image.filter(ImageFilter.MedianFilter(5)),.55)
hall=clean('auditorium')
hall.save(media/'hall.webp',quality=81,method=6)
clean('hall-portrait').save(media/'hall-mobile.webp',quality=77,method=6)
clean('club').save(media/'club.webp',quality=80,method=6)
background=hall.resize((800,500), Image.Resampling.LANCZOS)
frames=Path('/tmp/sar-composite')
frames.mkdir(exist_ok=True)
for i,path in enumerate(sorted(Path('/tmp/sar-curtain').glob('frame-*.png')),1):
    fabric=Image.open(path).convert('RGBA')
    # Grade the velvet separately from the projected light and retain its sheen.
    red,green,blue,alpha=fabric.split()
    cloth=Image.merge('RGB',(red.point(lambda x:x*.69),green.point(lambda x:x*.28),blue.point(lambda x:x*.33)))
    cloth=cloth.filter(ImageFilter.MedianFilter(3))
    Image.composite(cloth,background,alpha).save(frames/f'{i:03}.png')
for ext,options in [('webm',['-c:v','libvpx-vp9','-crf','37','-b:v','0']),('mp4',['-c:v','libx264','-crf','25','-movflags','+faststart'])]:
    subprocess.run(['ffmpeg','-y','-loglevel','error','-framerate','24','-i',str(frames/'%03d.png'),
                    '-an','-pix_fmt','yuv420p',*options,str(media/f'opening.{ext}')],check=True)
