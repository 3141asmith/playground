(function(root){
 'use strict';
 const physics=root.PhysicsModels||(typeof module!=='undefined'&&module.exports?require('../physics/models.js'):null);
 if(!physics)throw new Error('PhysicsModels must be loaded before MomentumModels.');
 function calculate({massA,massB,velocityA,velocityB,eventType,collisionType,impulse}){
  if(!Number.isFinite(massA)||massA<=0||!Number.isFinite(massB)||massB<=0)throw new RangeError('Object masses must be positive finite values.');
  if(!Number.isFinite(velocityA)||!Number.isFinite(velocityB))throw new RangeError('Initial velocities must be finite values.');
  let finalVelocityA,finalVelocityB;
  if(eventType==='collision'){
   if(collisionType!=='elastic'&&collisionType!=='stick')throw new RangeError('Choose an elastic or sticking collision.');
   const result=physics.collision(massA,massB,velocityA,velocityB,collisionType==='elastic');
   finalVelocityA=result.v1;finalVelocityB=result.v2;
  }else if(eventType==='explosion'){
   if(!Number.isFinite(impulse)||impulse<0)throw new RangeError('Explosion impulse must be a non-negative finite value.');
   finalVelocityA=velocityA-impulse/massA;
   finalVelocityB=velocityB+impulse/massB;
  }else throw new RangeError('Choose a collision or explosion.');
  const momentumBefore=massA*velocityA+massB*velocityB;
  const momentumAfter=massA*finalVelocityA+massB*finalVelocityB;
  const kineticEnergyBefore=.5*massA*velocityA*velocityA+.5*massB*velocityB*velocityB;
  const kineticEnergyAfter=.5*massA*finalVelocityA*finalVelocityA+.5*massB*finalVelocityB*finalVelocityB;
  return {
   finalVelocityA,finalVelocityB,momentumBefore,momentumAfter,
   kineticEnergyBefore,kineticEnergyAfter,
   changeMomentumA:massA*(finalVelocityA-velocityA),
   changeMomentumB:massB*(finalVelocityB-velocityB)
  };
 }
 const api={calculate};
 if(typeof module!=='undefined'&&module.exports)module.exports=api;
 root.MomentumModels=api;
})(typeof window==='undefined'?globalThis:window);
