// F-22 pictures
require('./util.cjs')([
['r_q',"SW.setKind('f22');SW.go();SW.setTime(2);S.p.y+=300;run(3);near([-10,3.4,-12],42)"],
['r_nose',"near([-4.5,2.2,-9.5],46)"],['r_top',"near([0,24,1],50)"],
['r_ab',"K.Space=1;run(3);near([8,2.6,19],44)"],['r_abside',"eye(new V(-13,1.5,13).applyQuaternion(S.q).add(S.p),new V(0,0,10).applyQuaternion(S.q).add(S.p),50)"],
['r_abdusk',"SW.setTime(1);run(.4);near([-7,2.5,17],46);K.Space=0"],
['r_bay',"SW.setTime(2);run(2);SW.WP.doorT=2;run(.6);near([-7,-4,-7],46)"],['r_chase',"SW.view(0);K.Space=1;run(2.5);K.Space=0"]]);
