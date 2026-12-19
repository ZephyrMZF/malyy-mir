'use strict';
/* util.js — Общие помощники: выбор элементов страницы, форматирование */

const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const V3=THREE.Vector3;
const fmt=n=>Math.round(n).toLocaleString('ru-RU');
