'use strict';
/* story.js — Заставки между миссиями и скрытые миссии.

   КАК ПРАВИТЬ ТЕКСТЫ. Все реплики лежат в объекте STORY ниже:
     who    кто говорит (подпись над текстом)
     before показывается перед первым вылетом на миссию
     after  показывается в окне «Миссия выполнена» после первого прохождения
   Любое поле можно оставить пустым или убрать, тогда заставки не будет.
   Тексты сейчас нейтральные, сюжета в них нет: замени их своими. */

const STORY={
 m1:{who:'Диспетчер',before:'База вызывает Кроху. Ветер слабый, полоса свободна. Три кольца над лугами и домой. Взлёт разрешаю.',after:'Посадку вижу. Для первого вылета чисто.'},
 m2:{who:'Диспетчер',before:'На ферме ждут посылку. По земле долго, по воздуху быстрее. Аккуратнее с грузом.',after:'Посылку приняли. Фермер передаёт спасибо.'},
 m3:{who:'Метеостанция',before:'Нам нужны замеры наверху. Поднимись до кольца и посмотри, как ведёт себя машина.',after:'Высота взята, данные записаны.'},
 m4:{who:'Диспетчер',before:'Три маяка давно никто не проверял. Пройди над ними на малой высоте.',after:'Маяки на месте. Можно отдыхать.'},
 m5:{who:'Судья',before:'Восемь колец по кругу, время пошло. Не зевай на поворотах.',after:'Отличное время. Зрители довольны.'},
 m6:{who:'Диспетчер',before:'Дальняя площадка ждёт груз. Почти километр без остановок.',after:'Груз на месте. Дальний рейс закрыт.'},
 m7:{who:'Диспетчер',before:'Облёт Крохи по большому кругу. Десять колец и ни одного пропуска.',after:'Вокруг всей Крохи за один вылет. Неплохо.'},
 m8:{who:'Спасатель',before:'В горах просят помощи. Подлети и посади машину прямо у них.',after:'Люди в безопасности. Спасибо.'},
 m9:{who:'Диспетчер',before:'Противоположная точка Крохи и обратно. Топлива впритык, считай запас.',after:'Ты долетел до самого края Крохи. Возвращайся домой.'},
 ny:{who:'Диспетчер',before:'Праздничный рейс: три площадки и подарки. Успей до боя курантов.',after:'Все подарки доставлены. С наступающим!'},
 h1:{who:'Незнакомый голос',before:'Ты всё-таки нашёл вышку. Её не было ни на одной карте. Пролети по кольцам и сядь рядом.',after:'Теперь она у тебя на карте.'},
 h2:{who:'Судья',before:'Три чистых вылета подряд. Этого не забывают. Шесть колец по большому кругу, время ограничено.',after:'Чистая работа с первого до последнего кольца.'},
 h3:{who:'Незнакомый голос',before:'Говорят, ты умеешь лететь у самой земли. Проверим. Пять колец на высоте десяти метров.',after:'Ниже летают только птицы.'}
};

/* ---------- заставка ---------- */
let cutOpen=false;
function cutscene(who,text,done){
  const el=$('#cut');$('#cutwho').textContent=who||'';$('#cuttext').textContent=text;el.style.display='flex';cutOpen=true;
  const close=()=>{if(!cutOpen)return;cutOpen=false;el.style.display='none';document.removeEventListener('keydown',onKey,true);done();};
  const onKey=e=>{if(e.key==='Enter'||e.key===' '||e.key==='Escape'){e.preventDefault();e.stopPropagation();close();}};
  document.addEventListener('keydown',onKey,true);
  $('#cutgo').onclick=close;$('#cutgo').focus();
}

/* Запуск полёта: перед первым вылетом на миссию показывается заставка (если не выключена в настройках) */
function launch(mid){
  const st=mid&&STORY[mid];
  S.seen=S.seen||{};
  if(st&&st.before&&!S.seen[mid]&&ST().cuts!==false){
    S.seen[mid]=1;saveS();
    cutscene(st.who,st.before,()=>startFlight(mid));
  }else startFlight(mid);
}
/* Реплика после выполнения. Возвращает HTML для окна результата или пустую строку */
function storyAfter(mid,first){
  const st=STORY[mid];if(!first||!st||!st.after||ST().cuts===false)return '';
  return `<p class="story"><b>${esc(st.who||'')}</b><br>${esc(st.after)}</p>`;
}

/* ---------- скрытые миссии ----------
   Открываются один раз и запоминаются в S.hid. Условия открытия:
     h1  найти секретную вышку (SECRET) и подлететь к ней
     h2  выполнить три миссии подряд без аварий и провалов (счётчик S.streak)
     h3  получить достижение «Бреющий полёт» */
const SECRET={h:205,d:760,height:46};
let secretPos=null;   // точка в середине вышки, считается после постройки мира
function unlockHidden(id){
  S.hid=S.hid||{};if(S.hid[id])return;
  const m=MISSIONS.find(x=>x.id===id);if(!m)return;
  S.hid[id]=Date.now();saveS();
  toast('Открыта скрытая миссия: «'+m.name+'»');AUD.win();
}
function hiddenTick(){
  if(!fl||fl.crashed||FLY.paused||FLY.ended||(S.hid&&S.hid.h1))return;
  if(!secretPos)secretPos=dirAt(SECRET.h,SECRET.d).multiplyScalar(R_PLANET+SECRET.height/2);
  if(fl.pos.distanceTo(secretPos)<55)unlockHidden('h1');
}
