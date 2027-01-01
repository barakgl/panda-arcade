export const style = `
#peak{z-index:2;position:fixed;inset:0;color:white;pointer-events:none;touch-action:none;--d:clamp(56px,min(18vh,18vw),92px);font-weight:900}
#peak canvas{position:absolute;inset:0;width:100%;height:100%}
#peak :is(.peakMove,button){pointer-events:auto;touch-action:none;-webkit-user-select:none;user-select:none}
#peak .peakMove{position:absolute;left:0;bottom:0;width:48%;height:76%;display:flex;align-items:end;justify-content:center;gap:clamp(6px,4vw,40px);padding-bottom:max(5vh,env(safe-area-inset-bottom))}
#peak .peakMove i,#peak button{display:grid;place-content:center;box-sizing:border-box;width:var(--d);height:var(--d);border-radius:50%;border:3px solid #ffffffc9;background:#12234cbf;color:white;box-shadow:inset 0 -6px 0 #14234066,0 4px 0 #0c18388f;font-size:calc(var(--d)*.4);text-shadow:0 2px 0 #182043;font-style:normal;padding:0}
#peak button{position:absolute;right:max(3vw,env(safe-area-inset-right));bottom:max(6vh,env(safe-area-inset-bottom));background:#067fadc9;font-size:clamp(11px,1.3vw,16px);line-height:1.2}
#peak .peakMove i,#peak button{backdrop-filter:blur(4px);background-color:#14234feb;}
#peak button:before{content:'▲';font-size:calc(var(--d)*.38)}
#peak .peakBoost{right:calc(max(3vw,env(safe-area-inset-right)) + var(--d) + 2vw);background:#db5040dc;bottom:max(4vh,env(safe-area-inset-bottom))}
#peak .peakBoost:before{content:'➤'}
#peak .peakBoost.cool{background:#394969c9;border-color:#bec8da}
#peak .peakMove[data-x="-1"] i:first-child,#peak .peakMove[data-x="1"] i:last-child,#peak button.down{background:#f49814;transform:translateY(4px)}
#peak button.peakExit{left:max(16px,env(safe-area-inset-left));top:68px;width:46px;height:34px;border-width:2px;font-size:13px;border-radius:15px;background:#15284ccf}
#peak .peakExit:before{display:none}
@media(orientation:portrait){#peak{--d:clamp(52px,18vw,92px)}}
`;
