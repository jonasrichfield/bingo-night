(function(root){'use strict';
const regular='Regular mode: Everyone except the winner takes a shot.';
const bluffRule='Bluffing mode: Keep your poker face! Guess the secret winner. If the group guesses correctly, the winner takes a shot. If the group guesses wrong, everyone takes a shot. The winner keeps the prize either way.';
const optional='All forfeits are optional; an alcohol-free shot or skipping is always fine.';
function begin(state,winnerToken){if(state.bluff||!state.players[winnerToken])return false;state.bluff={winnerToken,candidates:Object.entries(state.players).map(([token,p],i)=>({id:String(i+1),token,name:p.name})),votes:{},result:null};state.phase='voting';return true}
function vote(state,token,id){const b=state.bluff;if(state.phase!=='voting'||!b||!b.candidates.some(c=>c.token===token)||!b.candidates.some(c=>c.id===id))return false;b.votes[token]=id;return true}
function tally(b){return b.candidates.map(c=>({id:c.id,name:c.name,count:Object.values(b.votes).filter(v=>v===c.id).length}))}
function choices(b){const tall=tally(b),max=Math.max(0,...tall.map(c=>c.count));return tall.filter(c=>c.count===max)}
function reveal(state,id){const b=state.bluff;if(state.phase!=='voting'||!b||!choices(b).some(c=>c.id===id))return false;const guess=b.candidates.find(c=>c.id===id),winner=b.candidates.find(c=>c.token===b.winnerToken);if(!winner||!guess)return false;b.result={guess:guess.name,correct:guess.token===winner.token};state.winner=winner.name;state.phase='ended';return true}
function publicData(state){const b=state.bluff;return {gameMode:state.gameMode==='bluff'?'bluff':'regular',ballot:state.phase==='voting'&&b?{candidates:b.candidates.map(c=>({id:c.id,name:c.name})),votesCast:Object.keys(b.votes).length,total:b.candidates.length}:null,bluffResult:b?.result||null}}
function privateData(state,token){const b=state.bluff;return {myVote:b&&token?b.votes[token]||null:null,secretWon:!!(b&&token&&state.phase==='voting'&&b.winnerToken===token)}}
function message(s){if(s.phase==='ended'&&s.winner){if(s.bluffResult)return 'The group guessed '+s.bluffResult.guess+' — '+(s.bluffResult.correct?'correct! The winner takes a shot.':'wrong! Everyone takes a shot.')+' '+optional;return 'Everyone except the winner takes a shot. '+optional}
return (s.gameMode==='bluff'?bluffRule:regular)+' '+optional}
const api={begin,vote,tally,choices,reveal,publicData,privateData,message,regular,bluffRule,optional};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.BingoBluff=api;
})(typeof window!=='undefined'?window:globalThis);
