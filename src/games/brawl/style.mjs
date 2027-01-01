// This stylesheet lives in the game overlay's shadow root.
export const style = `
:host{position:fixed;inset:0;z-index:2;pointer-events:none;font:900 clamp(11px,2.7dvh,20px)/1.1 "Trebuchet MS",system-ui,sans-serif;color:white;text-transform:uppercase;--ice:#a1efff}
*{box-sizing:border-box;touch-action:none;-webkit-tap-highlight-color:transparent}
[hidden],#hint:empty{display:none!important}
button{pointer-events:auto;font:inherit;color:white;cursor:pointer;text-transform:uppercase;background:#18284e;border:2px solid #c4f2ff;border-radius:1em;padding:.6em .8em;}
#pad button{display:flex;flex-direction:column;align-items:center;justify-content:center;padding:0;border-radius:50%;aspect-ratio:1;line-height:1.02;background:linear-gradient(#48638b,#192947)}
@media(orientation:landscape) and (max-width:720px){#mini{top:4%;width:14vw}#hint{max-width:50%;white-space:normal;text-align:center}}
#pad #jump{background:linear-gradient(#75deff,#0075d9)}
#pad svg{width:48%;fill:white;filter:drop-shadow(0 1px 1px #142449)}
#pad.dim button:not(.held),#pad.dim #stick:not(.tracking){opacity:.56}
#time,#hint,#banner,#scores,.tag,#mini,#guide,#help{position:absolute}
#time,#hint,#banner,#scores,#guide{left:50%;transform:translateX(-50%)}
#time,#hint,.tag,#mini,.player{background:#0d1c40eb;border:.14em solid #91cef6;border-radius:.7em;box-shadow:0 .14em .17em #1320488a}
#time{top:2%;font-size:1.6em;min-width:5em;text-align:center;border-color:#ffe36f;padding:.16em .66em}
#hint{top:11%;padding:.38em .88em;text-transform:none;font-size:1em;white-space:nowrap}
#banner{top:26%;font-size:12dvh;color:#ffdb33;-webkit-text-stroke:.08em #131c38;paint-order:stroke fill;text-shadow:0 .1em #121e42}
#help{top:3%;right:max(8.8vw,calc(env(safe-area-inset-right) + 74px));font-size:1.22em;height:max(39px,2.7em);aspect-ratio:1;border-radius:50%;padding:0}
#mini{top:2.6%;left:max(9vw,calc(env(safe-area-inset-left) + 73px));width:min(17vw,28dvh);height:auto;background:#081a3ebd}
.tag{transform:translate(-50%,-50%);padding:.22em .5em;border-color:var(--tint);text-overflow:ellipsis;white-space:nowrap;max-width:12vw;overflow:hidden;font-size:.93em}
.tag.mine{background:#ce194a;border-color:white;z-index:1}
#scores{display:flex;bottom:max(2%,env(safe-area-inset-bottom));gap:.64em;justify-content:center;font-size:clamp(10px,min(2.8dvh,1.3vw),22px)}
.player{display:flex;align-items:center;min-width:7.5em;gap:.35em;padding:.18em .54em .28em .18em;border-color:var(--tint)}
.player.mine{border-color:white;box-shadow:0 0 .8em var(--tint)}
.player img{width:3.5em;height:3.5em;background:var(--tint);border-radius:50%;border:1px solid white}
.player strong{display:block;font-size:1.68em;line-height:1}
.player span{display:block;max-width:5.55em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:.86em}
.player small{color:var(--tint);font-size:.8em;letter-spacing:.12em}
.player i{display:block;margin-top:.17em;height:.22em;background:#8affa1}
:host(.crowd) #scores{gap:.32em;font-size:min(1.19vw,2.4dvh)}
:host(.crowd) .player{min-width:4.3em;padding:.3em .44em}
:host(.crowd) .player img{display:none}
:host(.crowd) .player span{max-width:4.25em}
#guide{z-index:5;top:50%;transform:translate(-50%,-50%);pointer-events:auto;padding:1em 1.35em .5em;border:2px solid #9bddff;border-radius:1.3em;background:linear-gradient(145deg,#274d81,#0e1a40);width:min(89vw,49em);box-shadow:0 1em 5em #071234aa;text-align:center;overflow:auto;max-height:94dvh}
#guide,#guide *{touch-action:pan-y}
h2{font-size:1.64em;color:#ffe450;margin:.2em 1.3em .64em}
#close{position:absolute;right:.55em;top:.55em;padding:.28em .65em}
#moves{display:grid;grid-template-columns:1fr 1fr;gap:.43em;margin:.75em 0}
#moves div{padding:.7em .8em;border-radius:.6em;background:#091b3f99;font-size:max(11px,.96em);text-transform:none;text-align:left}
#moves b{color:#99edff;display:inline-block;margin-right:.64em;text-transform:uppercase}
#guide button{margin:.22em}
#guide p{color:#ffdb4d;font-size:.86em}
@media(pointer:fine) and (min-height:520px){#pad{display:none}}
@media(orientation:portrait){
#hint{top:12%;font-size:2.75vw}
#mini{top:3%;width:18vw}
#time{font-size:4.3vw}
#scores{bottom:28%;font-size:2.3vw}
:host(.crowd) #scores{font-size:2.03vw}
#help{top:2%;right:18%;height:44px;font-size:20px}
#hint{top:10%;max-width:94%;white-space:normal;text-align:center}
.tag{font-size:2.7vw;max-width:17vw}
#moves{grid-template-columns:1fr}
#guide{font-size:3.35vw}
}
`;
