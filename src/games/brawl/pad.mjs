export const padMarkup = `<div id="pad">
        <aside id="moveZone" aria-label="Movement joystick">
          <div id="stick">
            <span>◀</span><span>▶</span><span>▼</span><i></i>
          </div>
        </aside>
        <aside id="actions">
          <button data-k="8" id="attack">
            <svg viewBox="0 0 40 40">
              <path
                d="M2 25 6 13Q8 9 12 12L11 19H14L16 8Q19 5 22 8L21 18H24L26 9Q29 7 32 11L30 20H33L35 14Q40 14 39 19L36 29 29 36H13ZM7 24 10 29H16L21 23Z"
                fill-rule="evenodd"
              /></svg
            ><span>Hit</span>
          </button>
          <button data-k="4" id="jump">
            <svg viewBox="0 0 40 40">
              <path d="M2 21 20 3 38 21H27V30H13V21ZM13 33H27V37H13Z" /></svg
            ><span>Jump</span>
          </button>
          <button data-k="1024" id="alt"><i></i><span></span></button
          ><button data-k="128" id="skill"><i></i><span></span></button>
          <button data-k="32" id="guard">
            <svg viewBox="0 0 40 40">
              <path
                d="M20 2 36 8 34 24Q31 32 20 38 9 32 6 24L4 8ZM20 8 10 12 12 23Q14 28 20 31Z"
                fill-rule="evenodd"
              /></svg
            ><span>Guard</span>
          </button>
        </aside>
      </div>
    `;
export const padCSS = `#pad {
  --unit: min(1dvh, 0.47vw);
  --edge: max(2.4vw, env(safe-area-inset-right), env(safe-area-inset-left));
  pointer-events: none;
  position: absolute;
  inset: 0;
}
@media(orientation:portrait){
:host #pad{--unit:.81vw}
:host([data-size="large"]) #pad{--unit:.86vw}
}
#moveZone {
  position: absolute;
  left: 0;
  bottom: 0;
  width: 34%;
  height: 61%;
  pointer-events: auto;
  touch-action: none;
}
#stick {
  position: absolute;
  bottom: max(6%, env(safe-area-inset-bottom));
  left: var(--edge);
  width: calc(31 * var(--unit));
  aspect-ratio: 1;
  pointer-events: none;
  border-radius: 50%;
  border: 2px solid #fff9;
  background: radial-gradient(
    #0a1b3f50 0 43%,
    #203c6299 44% 65%,
    #6bb5db80 66% 69%,
    #14244466 70%
  );
  box-shadow:
    0 3px 8px #041c48aa,
    inset 0 0 1.6em #132950aa;
}
#stick i {
  position: absolute;
  inset: 27%;
  border: 2px solid #e0f6ff;
  border-radius: 50%;
  background: linear-gradient(145deg, #fff, #93d2ff 69%, #589bcc);
  box-shadow:
    0 4px 0 #1b4174aa,
    0 7px 14px #0a1538aa,
    inset 0 0.3em #fff6;
}
#stick span {
  position: absolute;
  font: 700 calc(4 * var(--unit)) system-ui;
  color: #ffffffcc;
  line-height: 1;
  transform: translate(-50%, -50%);
  top: 50%;
  left: 13%;
}
#stick span:nth-child(2) {
  left: 87%;
}
#stick span:nth-child(3) {
  left: 50%;
  top: 85%;
}
#stick.tracking {
  border-color: #a5faff;
  background-color: #1d40727d;
}
#stick.tracking i {
  background: linear-gradient(145deg, #fff, #55f8ff);
}
#actions {
  position: absolute;
  right: var(--edge);
  bottom: max(4%, env(safe-area-inset-bottom));
  width: calc(47 * var(--unit));
  height: calc(41 * var(--unit));
}
#pad #actions button {
  position: absolute;
  pointer-events: auto;
  font-size: max(11px, calc(3.05 * var(--unit)));
  font-weight: 400;
  letter-spacing: 0.015em;
  border: 0.18em solid #fff;
  box-shadow:
    0 0 0 0.19em #142648a6,
    0 0.34em 0 #152346aa,
    inset 0 0 0 0.25em #fff3;
  text-shadow: 0 0.1em 0.16em #071c46;
  touch-action: none;
}
#actions #attack {
  right: 0;
  bottom: 3%;
  width: 44%;
  background: linear-gradient(
    167deg,
    #ff9365,
    #ff394f 52%,
    #db1745 53%,
    #fb385f
  );
}
#actions #jump {
  right: 6%;
  top: 0;
  width: 37%;
}
#actions #guard {
  left: 8%;
  bottom: 0;
  width: 30%;
}
#actions #skill {
  left: 9%;
  top: 9%;
  width: 34%;
  background: linear-gradient(150deg, #ffdc45, #ff8617 55%, #dc5416);
  isolation: isolate;
  overflow: hidden;
}
#skill i {
  width: 46%;
  display: grid;
  place-items: center;
}
#pad #skill svg {
  width: 100%;
}
#skill.charging:before {
  content: "";
  position: absolute;
  inset: 0;
  background: conic-gradient(#112b52e8 var(--wait), #14305536 0);
  z-index: -1;
}
#skill.charging i {
  opacity: 0.62;
}
#pad #guard span {
  font-size: 0.9em;
}
#pad #jump.recover {
  background: linear-gradient(#72ffec, #22b196);
  box-shadow: 0 0 1em #74f5ff;
}
#pad #actions button.held {
  filter: brightness(1.32);
  scale: 0.92;
  border-color: #fff0b9;
  box-shadow:
    inset 0 0 0.7em #20355999,
    0 0 0.8em #feefa6;
}
#pad #actions button > * {
  pointer-events: none;
}
:host([data-side="right"]) #moveZone {
  left: auto;
  right: 0;
}
:host([data-side="right"]) #stick {
  right: var(--edge);
  left: auto;
}
:host([data-side="right"]) #actions {
  left: var(--edge);
  right: auto;
  transform: scaleX(-1);
}
:host([data-side="right"]) #actions button {
  transform: scaleX(-1);
}
:host([data-size="large"]) #pad {
  --unit: min(1.14dvh, 0.49vw);
}
#actions #alt {
  left: -24%;
  top: 36%;
  width: 30%;
  isolation: isolate;
  overflow: hidden;
  background: linear-gradient(150deg, #bd8cff, #904cee 55%, #6327b7);
}
#alt i {
  width: 42%;
  display: grid;
  place-items: center;
}
#pad #alt svg {
  width: 100%;
}
#alt.charging:before {
  content: "";
  position: absolute;
  inset: 0;
  background: conic-gradient(#112b52e8 var(--wait), #14305536 0);
  z-index: -1;
}
#alt.charging i {
  opacity: 0.6;
}
`;
