import math, time
from phone import Phone

p = Phone('com.oopsgames.soggy')
p.launch()
p.wait('ROOM 1')
time.sleep(25)
p.shot('1-start')
p.record()
time.sleep(1)
p.mark('rub')
# Five strokes a second is the rhythm the game rewards; the slow drift throws mud on every wall.
points = []
for i in range(int(21 / 0.03)):
    t = i * 0.03
    points.append((t, p.w * (0.5 + 0.2 * math.sin(t * 0.9)) + 62 * math.sin(2 * math.pi * 2.5 * t), p.h * (0.55 + 0.16 * math.sin(t * 1.3))))
p.move(points)
p.mark('rubbed')
p.shot('2-rubbed')
p.wait('(NEXT ROOM|TRY AGAIN)')
p.mark('result')
time.sleep(3)
p.shot('3-result')
p.stop()
