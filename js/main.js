'use strict';
/* main.js — Точка входа: загрузка сохранения и показ меню */

/* старт */
S=loadS()||newSave();S.settings=Object.assign({},DEF,S.settings||{});if(S.mouse!==undefined)S.settings.mouse=S.mouse!==false;ensureCraft();saveS();IN.inv=S.settings.inv;
go('hangar');showMenu();
