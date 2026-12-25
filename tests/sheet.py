import os,sys
from PIL import Image
n=sys.argv[1:];W,H=960,540;D=os.environ.get('OUT',os.path.join(os.path.dirname(os.path.abspath(__file__)),'out'))+'/'
m=Image.new('RGB',(W*2,H*((len(n)+1)//2)))
for i,k in enumerate(n): m.paste(Image.open(D+k+'.png').convert('RGB').resize((W,H)),((i%2)*W,(i//2)*H))
m.save(D+'sheet.png')
