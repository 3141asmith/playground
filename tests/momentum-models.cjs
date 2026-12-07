const assert=require('node:assert/strict');
const {calculate}=require('../momentum/models.js');
const near=(actual,expected)=>assert(Math.abs(actual-expected)<1e-10,`${actual} != ${expected}`);

const elastic=calculate({massA:2,massB:2,velocityA:3,velocityB:-1,eventType:'collision',collisionType:'elastic'});
near(elastic.finalVelocityA,-1);
near(elastic.finalVelocityB,3);
near(elastic.momentumBefore,elastic.momentumAfter);
near(elastic.kineticEnergyBefore,elastic.kineticEnergyAfter);

const sticking=calculate({massA:2,massB:1,velocityA:3,velocityB:0,eventType:'collision',collisionType:'stick'});
near(sticking.finalVelocityA,2);
near(sticking.finalVelocityB,2);
near(sticking.momentumBefore,sticking.momentumAfter);
near(sticking.kineticEnergyBefore,9);
near(sticking.kineticEnergyAfter,6);

const explosion=calculate({massA:2,massB:1,velocityA:0,velocityB:0,eventType:'explosion',impulse:6});
near(explosion.finalVelocityA,-3);
near(explosion.finalVelocityB,6);
near(explosion.changeMomentumA,-6);
near(explosion.changeMomentumB,6);
near(explosion.momentumBefore,explosion.momentumAfter);
assert(explosion.kineticEnergyAfter>explosion.kineticEnergyBefore);

assert.throws(()=>calculate({massA:0,massB:1,velocityA:0,velocityB:0,eventType:'collision',collisionType:'elastic'}),RangeError);
assert.throws(()=>calculate({massA:1,massB:1,velocityA:0,velocityB:0,eventType:'explosion',impulse:-1}),RangeError);
console.log('PASS elastic and sticking collisions, explosion impulses, momentum conservation, kinetic energy and invalid inputs');
