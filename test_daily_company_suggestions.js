'use strict';
const fs=require('fs');
const html=fs.readFileSync(__dirname+'/index.html','utf8');
if(!html.includes('id="dailyCompany" maxlength="100" required list="dailyCompanyOptions" autocomplete="organization"'))throw Error('Daily employer field is missing its autocomplete list');
if(!html.includes('<datalist id="dailyCompanyOptions"></datalist>'))throw Error('Daily employer datalist is missing');
const start=html.indexOf('function renderDailyLog()'),end=html.indexOf('function initDailyVoiceInput()',start);
if(start<0||end<0)throw Error('Daily log renderer not found');
const render=html.slice(start,end);
for(const fragment of ["$('#dailyCompanyOptions')","companyOptions.replaceChildren()","entry.company","toLocaleLowerCase()","option.value=name","companyOptions.append(option)"])if(!render.includes(fragment))throw Error('Employer suggestions do not safely rebuild from local records: '+fragment);
if(!render.includes('seen.has(key)'))throw Error('Duplicate employer suggestions are not removed');
console.log('PASS daily employer autocomplete is populated from existing local records, case-insensitive and deduplicated');

const calendarStart=html.indexOf("$('#exportDailyCalendar').addEventListener('click'");
const calendarEnd=html.indexOf("$('#exportDailyLog').addEventListener('click'",calendarStart);
if(calendarStart<0||calendarEnd<0)throw Error('Calendar export handler is missing');
const calendar=html.slice(calendarStart,calendarEnd);
for(const fragment of ["x.worked&&isValidISODate(x.date)","DTSTART;VALUE=DATE:","DTEND;VALUE=DATE:","SUMMARY:","text/calendar;charset=utf-8","agrodias-calendario-jornadas.ics","foldIcsLine","escapeIcsText"])if(!calendar.includes(fragment))throw Error('Calendar export is missing required iCalendar handling: '+fragment);
for(const language of ['es','ar','en','fr']){const start=html.indexOf(language+':{',html.indexOf('const dailyWords='));const end=html.indexOf('},',start);const words=html.slice(start,end);if(!words.includes("exportCalendar:")||!words.includes("calendarEmpty:"))throw Error('Calendar export labels are missing for '+language)}
if(!html.includes('id="exportDailyCalendar"'))throw Error('Calendar export button is missing');
console.log('PASS daily work log exports worked dates as localized, escaped and folded iCalendar events');
