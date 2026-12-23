import math, time
from phone import Phone

p = Phone('com.oopsgames.soggy')
p.launch()
p.wait('ROOM 1')
time.sleep(25)
p.shot('1-start')
p.clock(50)
p.record()
p.start()
p.rest(0.4)
# Five strokes a second is the rhythm the game rewards; the slow drift throws mud on every wall.
STROKE, EACH = 0.2, 14
for part in range(8):
    p.mark(f'rub {part + 1}')
    points = []
    for i in range(EACH + 1):
        t = i * STROKE
        s = part * EACH * STROKE + t
        points.append((t, p.w * (0.5 + 0.2 * math.sin(s * 0.9)) + 62 * (-1) ** i, p.h * (0.55 + 0.16 * math.sin(s * 1.3))))
    p.move(points)
    if part == 4:
        p.shot('2-rubbed')
    if p.find('(NEXT ROOM|TRY AGAIN)'):
        break
p.wait('(NEXT ROOM|TRY AGAIN)', 1800)
p.mark('result')
p.rest(3)
p.shot('3-result')
p.stop()
