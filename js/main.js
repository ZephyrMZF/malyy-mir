'use strict';
/* main.js — Точка входа: загрузка сохранения и показ меню */

/* старт */
S=loadS()||newSave();S.settings=Object.assign({},DEF,S.settings||{});if(S.mouse!==undefined){S.settings.mouse=S.mouse!==false;delete S.mouse;}S.drafts=Array.isArray(S.drafts)?S.drafts:[];S.ach=S.ach||{};S.seen=S.seen||{};S.hid=S.hid||{};applyWinter();ensureCraft();saveS();IN.inv=S.settings.inv;
go('hangar');showMenu();
