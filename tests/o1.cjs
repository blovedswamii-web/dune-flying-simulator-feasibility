// A third of the checks in o_fly.cjs, so that they can run side by side
require('./util.cjs')(require('./o_fly.cjs').filter((_,i)=>i%3==0));
