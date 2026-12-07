# Prototype mock datasets

> Extracted in C02 by grep from `al-arz-school/{student,parent,teacher}-app.html` (read-only, someone else's repo). Line numbers are declaration lines. This file feeds the mock seed (`src/mocks/`). Seed values follow the **spec** shapes in `spec-<module>.md`. Use these datasets for names, dates and amounts, not for field names.

"Today" in all three apps is **Mon 16 Nov 2026**, and "now" is 09:41 (`AG_NOW`). The term is the 1st term of 2026–2027. Marks are out of 20 and the pass mark is 10. Money is in USD.
Subject codes: `M` Maths, `Ar` Arabic, `Fr` French, `En` English, `Ph` Physics & Chemistry, `Bi` Life & Earth Sciences, `Hi` History/Geo/Civics, `PE`. Parent EB6 adds `M6/Ar6/Fr6/En6/Sc6` and `Art`.

## student-app.html (Omar Haddad, EB9 B)

| Variable | Line | Shape (fields / element example) | Used by screens (#) | Notes |
|---|---|---|---|---|
| SUBJ | 853 | `{M:'#0f9d8f',Ar:'#7c3aed',Fr:'#2563eb',En:'#6366f1',Ph:'#0ea5e9',Bi:'#ef4444',Hi:'#f59e0b',PE:'#10b981'}` | all | subject colour map |
| TT_DAYS / TT_DATE / TT_START | 862 / 863 / 864 | `['Mon'..'Fri']`; `{Mon:16,…,Fri:20}`; `['07:50','08:40','09:30','10:40','11:30','12:40','13:30']` | 06 | week of 16–20 Nov, 7 periods |
| timetable | 875 | 7 rows: `{t:'08:40',p:'P2',c:'M',n:'Mathematics',r:'204',tch:'Ms. Khoury',now:true}`; P4 Bi has `online:true` | 04, 06 | Monday; weekly grid in AG_TT |
| homework (let) | 885 | 6 items `{id,c,n,subj,tch,due:'Wed 18 Nov',status:'todo'\|'submitted'\|'missing'\|'marked',desc}` + optional `reminder`, `submitted`, `mark`, `max`, `feedback`, `late:true` | 04, 12, 13 | e.g. id 3 `marked` 9/10; id 2 `missing` |
| subjects | 896 | 7 `{c:'M',n:'Mathematics',t:'Ms. Khoury',col,asmts:[{name:'Quiz — Radicals & real numbers',type:'Quiz'\|'Test'\|'Homework'\|'Exam'\|'Project',max:20,weight:15,score:18,date:'05 Nov',draft?:true}]}` | 14, 15, 33 | average = Σ(score/max·20·weight)/Σweight over non-draft |
| exams | 937 | 9 `{c:'Fr',n:'French',date:'Thu 26 Nov',time:'08:00',end:'10:00',dur:'120 min',room:'Hall A',seat:'B-14',topics,status:'upcoming'}`; done ones add `result:'35/40',s20:17.5` | 04, 19 | 7 upcoming (26 Nov–4 Dec) and 2 done |
| officialExams | 948 | `{n:'Brevet mock exam (blanc)',when:'March 2027',desc}` ×2 | 19 | Brevet in June 2027 |
| EXAM_RULES | 952 | string[6] | 19 | |
| RC_SUBJ | 955 | `[['M','Mathematics','Ms. Khoury'],…]` ×7 | 16, 17 | |
| RC_CLASS_AVG | 956 | `[13.9,13.2,12.8,14.1,13.5,14.0,13.1]` | 17 | order matches RC_SUBJ |
| reportCards | 957 | 4 `{id:'eb8t3',term:'3rd term',year:'2025–2026',cls:'EB8 B',marks:[7],avgs:[7],rank:'6 / 27',conduct,effort,att:'38 / 39 days · …',homeroom:'Mr. Karim Aoun',comment,cmts:[7]}`; `t1` is `locked:true,release:'Fri 11 Dec'` | 16, 17 | coordinator "Mrs. Nada Frem" is hard-coded @1882 |
| conductNotes | 974 | 4 `{d:'Fri 13 Nov',type:'pos'\|'con',cat:'Behaviour',by:'Mr. Nehme',t:'…',notified:false}` | 20 | |
| AG_TT / AG_TCH / AG_PERIOD_END / AG_NOW | 985 / 986 / 987 / 988 | `{Mon:['Ar','M','En','Bi','Fr','Hi','PE'],…}`; `{Ar:'Mr. Itani',…}`; end times; `'09:41'` | 06, 22 | EB9 B weekly timetable (the same in all 3 apps) |
| AG_WEEKS / AG_TODAY | 989 / 994 | 3 weeks of `'Mon 9 Nov'`…`'Fri 27 Nov'`; `'Mon 16 Nov'` | 22 | |
| AGENDA | 996 | `{'Tue 10 Nov':{topics:[7 strings\|null],given:[hwIds],notes:[str],remarks:[{by,tone:'pos'\|'con',t}]}}` | 04, 22 | 9 days |
| AG_SIGS | 1016 | `{'Tue 10 Nov':{name:'Fadi Haddad',time:'19:50',v:2,note:'Omar will hand in the map tomorrow. Sorry.'}}` | 22 | 9–12 Nov signed; 13 and 16 Nov unsigned |
| courses | 1076 | 8 `{c,n,col,tch:'Ms. Dana Khoury',room:'204',desc,mats:[{t:'pdf',n}]}` | 27, 28 | gives full teacher names and rooms |
| COURSE_HDR | 1092 | `{M:'Mathematics EB9',Ar:'اللغة العربية EB9',…}` | 28 | document headers |
| TOPICS | 1099 | 19 keys (radicals, identities, thales, pythagoras, trig, ohm, matter, neuron, reflex, genetics, labsafety, independence, institutions, geography, prophet, essay, petitprince, discours, ayyam, qawaed, pe), each `{lang:'en'\|'fr'\|'ar',chap:'Chapter 3',title,fig,intro,points[],formulas[],examples:[{title,steps[]}],exercises[]}` | 28 | content for the generated PDFs and slides |
| MAT_LESSONS | 1228 | 10 `{id:'L1',date:'Mon 16 Nov',p:'P2',c:'M',topic,tch,absent?:true,items:[{id:'a1',t:'board'\|'pdf'\|'slides'\|'video'\|'link',n,topic,board?,pages?,size?:'280 KB',slides?,dur?:'04:50',video?,url?}]}` | 27, 28 | 3 lessons on Fri 6 Nov are `absent` |
| MAT_ABSENT_DAY | 1258 | `'Fri 6 Nov'` | 27 | |
| MAT_REVISION | 1259 | 14 `{id:'r1',c:'M',t:'pdf',kind:'past'\|'summary'\|'extra',n,topic,pages,size}` | 27 | |
| MAT_BOOKS | 1276 | 7 `{id:'bk-M',c:'M',t:'pdf',textbook:1,n:'Mathematics EB9 — CRDP textbook',topic,pages:12,size:'2.4 MB'}` | 27 | |
| MAT_NEW | 1285 | `Set(['a1','a2','a3'])` | 27 | "New" markers |
| BOARDS | 1420 | keys thalesConv, density, rationalise, simplify: `{kind:'chalk'\|'white',date:'Mon 16/11/2026',title,fig,lines:[[text,style]],box}` | 28 | board-photo content |
| VSCRIPTS | 1550 | keys thales, pythagoras: `{caps:[[from,to,text]],draw}` | 28 | video captions |
| TERM_ATT | 1639 | `{days:33,attended:32,late:1,absent:0,excused:1}` | 25 | |
| attRows | 1640 | 8 `{d:'Thu 12 Nov',s:'present'\|'late'\|'excused'}` | 25 | |
| calEvents | 1644 | 9 `{d:'18 Nov',day:'Wed',title,type:'deadline'\|'meeting'\|'event'\|'holiday'\|'exam',col}` | 07 | |
| notifs (let) | 1656 | 4 `{t:'grade'\|'assign'\|'teacher'\|'school',title,desc,time:'20 min ago',unread}` | 05 | |
| chats | 1662 | 4 `{id:'khoury',name:'Ms. Khoury',sub:'Mathematics teacher',col,type:'teacher'\|'group'\|'class',last,time,unread}` | 08 | includes the class group "EB9 B · 28 members" |
| msgs | 1668 | `{khoury:[{who:'them'\|'me',t,time:'09:10'}],…}` | 09 | |
| libBorrowed | 1674 | `{n:'The Prophet',author:'Khalil Gibran',due:'Due 20 Nov',urg:'warn'}` ×2 | 29 | |
| libDigital | 1678 | `{n,author:'CRDP',meta:'official textbook · e-book'}` ×3 | 29 | one `n` contains HTML |
| sfees (let) | 1683 | 4 `{id,ic:'tuition'\|'bus'\|'books',title:'Tuition — 2nd instalment',desc,amount:1450,due:'Due 15 Dec',status:'due'\|'paid'}` | 30, 32 | $1,770 outstanding |
| PAY_METHODS | 1689 | `['Card','Bank transfer','OMT','Whish Money','Cash at the Finance Office']` | 30 | |
| gradeTrend | 1696 | `[{t:'EB8 T1',v:13.6},{t:'EB8 T2',v:14.2},{t:'EB8 T3',v:14.7}]` | 14 | used @1792 |
| (inline) news cards | 1812–1815 | 4 posts: author, time, title, body | 10 | Ms. Khoury, Administration ×2 (one tagged Weather), Dr. Rahal |
| (inline) profile | 1821–1825 | ID `ARZ-S-1041`, `o.haddad@alarz.edu.lb`, attendance 97%, guardian Mr. Fadi Haddad `+961 3 445 908`, alternate `+961 71 220 118`, Achrafieh, Beirut | 33 | |

## parent-app.html (Mr. Fadi Haddad, children Omar and Maya)

Per-child data is keyed `0` = Omar and `1` = Maya.

| Variable | Line | Shape (fields / element example) | Used by screens (#) | Notes |
|---|---|---|---|---|
| SUBJ | 1354 | colour map (same values as student) | all | |
| children | 1360 | `{id:0,n:'Omar Haddad',grp:'EB9 B',num:'ARZ-S-1041',c:'#0f9d8f',att:97,present:true}`, `{id:1,n:'Maya Haddad',grp:'EB6 A',num:'ARZ-S-3188',att:99}` | 04, 39, 40 | |
| attHistory | 1365 | 5 `{d:'Thu 12 Nov',s:'ok'\|'warn'}` | 25 | not per child |
| subjectsByChild | 1366 | `{0:[7 subjects],1:[5]}`, same shape as student `subjects` | 14, 15, 17 | Maya's teachers: Ms. Nassif, Ms. Hamdan, Ms. Abi Nader, Ms. Zein, Dr. Rahal |
| chat (let) | 1430 | 3 `{who,t,time}` | 09 | Khoury thread messages |
| fees (let) | 1440 | 8 `{id,kid,ic:'tuition'\|'bus'\|'lab',title,desc,amount,due:'Due 30 Nov',status:'due'\|'paid'}` | 04, 30, 31, 32 | Omar $1,770 due; Maya $1,160 due |
| calEvents | 1452 | 9, same shape as student | 07 | adds `type:'fees'` |
| PERIODS / PERIOD_END | 1510 / 1511 | 7 start / end times | 06 | |
| TEACHERS | 1512 | `{'Ms. Khoury':'Dana Khoury',…,'Finance Office':'Finance Office'}` | 08, 09 | short name to full name (14 entries) |
| CLASS_AVG / RC_COMMENTS / PAST_OFFSETS | 1517 / 1518 / 1522 | per-child arrays (class averages, subject comments, offsets used to derive past-term marks) | 17 | |
| reportCards (let) | 1523 | `{0:[4],1:[2]}` `{id:'o1',term,year,cls,avg:14.7,rank:'6 / 27',conduct,effort,att,homeroom,comment,ack:false}`; the current term is `locked:true,release:'11 Dec'`; acknowledged ones have `ackOn:'Mon 23 Mar 2026'` | 16, 17, 18 | |
| homework (let) | 1540 | `{0:[6],1:[2]}` `{id:'h1',c,s:'Mathematics',t,title,due:'12 Nov',dueDay:'Thu',status,handed:'On time · Wed 11 Nov',mark,max,fb,late?,note?}` | 12, 13 | ids h1–h6 and m1–m2 |
| HW_LABEL | 1555 | `{todo:['To do','a'],…}` | 12 | status labels |
| conduct (let) | 1558 | `{0:[4],1:[1]}` `{id:'c3',d,type:'pos'\|'concern',cat,by,text,notified,ack?:false}` | 20, 21 | |
| CONDUCT_GRADE / NOTE_TYPE | 1569 / 1570 | `{0:'Very good',1:'Excellent'}`; types pos/concern/warning/detention | 20 | |
| EXAMS | 1573 | `{0:{range:'26 Nov – 4 Dec',room:'Hall A',list:[{d:'26 Nov',day:'Thu',time:'08:00–10:00',c:'Fr',s:'French'}]},1:{range:'30 Nov – 3 Dec',room:'Room 12',list:[4],note}}` | 19 | |
| threads (let) | 1593 | `{'0\|Ms. Khoury':{unread:1,msgs:chat},…}` (9 threads, key `kid\|contact`) | 05, 08, 09 | includes Administration and Finance Office |
| SLOT_TIMES / bookings | 1610 / 1611 | 18 ten-minute slots from 15:00; `[{kid:0,t:'Ms. Khoury',slot:2}]` | 44, 45 | `slotTaken` @1613 is a hash, not data |
| slips (let) | 1617 | 4 `{id:'s1',kid,title,when,cost:15,deadline:'Fri 4 Dec',details,status:'pending'\|'signed',signedOn?}` | 42, 43 | |
| TT_SUBJ / WEEK | 1626 / 1630 | `{0:{Ar:['Arabic','Mr. Itani','105'],…},1:{…,Art:['Art','Ms. Sfeir','Art room']}}`; `{0:{Mon:[7 codes]},1:{Mon:[6 codes]}}` | 06 | |
| AG_WEEKS / AG_TODAY / AG_NOW / AG_DAYFULL | 1637 / 1642 / 1643 | same as student | 22 | |
| AGENDA | 1645 | `{0:{'Tue 10 Nov':{topics[],hw:['h1'],notes[],remarks:[{by,tone:'concern'\|'positive',text}],sig:{time:'Tue 10 Nov, 19:50',seed:2,note}\|null}},1:{…}}` | 04, 22, 23, 24 | Maya has 6 periods |
| AG_GIVEN | 1683 | `{h4:'Mon 9 Nov',…}` | 22 | the day each homework was given |
| agSigned | 1685 | read from localStorage `skl-agenda-sign-p` | 23 | runtime state |
| notifs (let) | 1757 | 10 `{id,kid:0\|1\|null,type:'grades'\|'slip'\|'meet'\|'conduct'\|'concern'\|'att'\|'homework'\|'fees'\|'news',title,sub,time,go:'<screen key>',read}` | 05 | `go` is the target screen |
| DOC_TYPES | 1774 | `{k:'cert',n:'School certificate',ar:'إفادة مدرسية',fee:'Free'}` ×4 | 47 | |
| docReqs (let) / docForm | 1780 / 1784 | `{id:'d1',kid:0,type:'embassy',lang:'French',purpose,copies:2,date:'Tue 3 Nov',status:'ready'\|'submitted'}`; form defaults | 46, 47 | |
| profiles (let) | 1787 | `{0:{dob:'14 March 2012',blood:'O+',allergies:'None',medical,contacts:[[name,relation,phone]],pickup:[[name,relation,phone]]}}` | 40, 41 | Maya: A+, peanut allergy, EpiPen |
| SUBJECTS_BY_KID | 1796 | `{0:[{c:'M',n,col,tch:'Ms. Dana Khoury'}×7],1:[{c:'M6',b:'M',…}×5]}` | 27 | |
| COURSE_HDR | 1815 | adds the EB6 headers | 28 | |
| TOPICS | 1826 | 32 keys: the student set plus fractions, area, qissa, conte, present, lionmouse, plants, watercycle, arz, mylebanon, shita | 28 | |
| MATS | 2024 | `{0:{exam,lessons:[{d,p:2,s:'M',topic,absent?,att:[{id:'ob1',t,n,board?,topic?,pages?,size?,dur?,mb?,isNew?}]}],revision:[{s,items[]}],textbooks[]},1:{…}}` | 27, 28 | ids ob*/or*/ot* (Omar), yb*/yr*/yt* (Maya) |
| MAT_TODAY | 2104 | `'Mon 16 Nov'` | 27 | offline defaults `['ob5','ot1']` @2113 |
| VSCRIPTS | 2344 | thales, pythagoras | 28 | |
| BOARDS | 2433 | thalesConv, density, radicalsRat, radicalsSimp, plants, fractions | 28 | |
| (inline) help, news | 2859, 2873 | FAQ list; news cards | 37, 10 | |

## teacher-app.html (Ms. Dana Khoury, Maths, homeroom EB9 B)

Day numbers (`d:16`) mean November unless `m:'Dec'`.

| Variable | Line | Shape (fields / element example) | Used by screens (#) | Notes |
|---|---|---|---|---|
| SUBJ | 678 | colour map (`M` is `#4f46e5` here) | all | |
| classes | 680 | `{id:'m9b',code:'M',subj:'Mathematics',grp:'EB9 B',room:'204',time:'08:40',period:'P2',students:28}` ×3 (m9b, m9a EB9 A 26, m10 S1 B 24) | 04, 48, 49 | |
| ASMT / assessments | 687 / 693 | `{id:'q4',name,type,max:20,weight:15,date:'05 Nov',published:true}` ×4 (q4, t3, h41, pr); a deep copy for each class | 51, 53, 54, 55 | |
| rosters | 694 | `{m9b:[8],m9a:[7],m10:[6]}` `{n:'Omar Haddad',c:'#10b981',att:'p'\|'l'\|'a',g:{q4:18,t3:35,h41:10,pr:null}}` | 49, 50, 51, 52, 55, 56–64 | Omar is m9b index 4 |
| chat (let) | 729 | 3 `{who,t,time}` | 09 | |
| calEvents | 734 | 10, same shape as the others | 07 | |
| teachWeek | 747 | `{Mon:[{t:'08:40',c:'Mathematics EB9 B',r:'204'}],…}` | 04, 06 | |
| examsT (let) | 755 | `{id:'e1',cls:'EB9 B',title:'Quiz — Radicals',type:'MCQ'\|'Mixed',q:10,status:'graded'\|'published'\|'draft',date}` ×3 | 75–78 | |
| TOPICS | 773 | radicals, identities, thales, pythagoras, trig, quadratics, vectors, functions | 28 | |
| MAT_CLS | 824 | `{m9b:'EB9',m9a:'EB9',m10:'S1'}` | 27 | |
| cmLessons (let) | 825 | 8 `{id:'l1',cls:'m9b',d:16,p:'P2',topic,att:[{id:'a1',t,n,board?,topic?,pages?,size?,slides?,dur?,video?,seen:22,fresh?:1}]}` | 27, 65, 67, 68, 69 | `seen` counts |
| cmRev / cmTb | 851 / 863 | per class: `{id:'r1',t:'pdf',kind:'past'\|'sum',n,topic,pages,size,hdr,seen}`; textbooks `{…,textbook:1,seen:28}` | 27 | offline set `['t1']` @870 |
| CM_PERIOD | 969 | `{'07:50':'P1',…}` | 67 | |
| BOARDS | 1027 | 'thales-converse', 'radicals-rat', 'radicals-simp', 'discriminant': `{title,fig,lines,ex[],box}` | 28 | keys differ from the S/P keys |
| VSCRIPTS | 1259 | thales, pythagoras | 28 | |
| GUARD_M / GUARD_F + guardianOf() | 1412 / 1413 | first-name pools; Haddad returns `{name:'Mr. Fadi Haddad',phone:'+961 3 445 908',email:'haddad.family@gmail.com'}`, others are generated | 49, 64 | `stuId` @1411 gives `ARZ-S-…` |
| STAFF | 1427 | 7 full staff names | 74 | used in swapDuty @2477 |
| RC_SUBJ | 1430 | `{k:'Ar',n:'Arabic',coef:4,t:'Mr. Bilal Itani'}` ×8 | 56, 57 | has coefficients |
| HOMEROOM / LVL / QC | 1435 / 1436 / 1437 | `{m9b:'Ms. Dana Khoury',m9a:'Mr. Sami Daccache',m10:'Ms. Rita Salameh'}`; levels Excellent…Poor; 4 quick comments | 57 | |
| rcState seed | 1441–1443 | `[index,'approved'\|'comment',mathsComment,homeroomComment]` for m9b students 0, 1, 4, 5, 7 | 56, 57 | statuses draft/comment/submitted/approved; "Approved by Mrs. Frem" |
| RC_OVR / RC_CLASS_AVG | 1446 / 1447 | `{'m9b:4':{marks:{Ar:14.3,…},rank:4,att:{present:32,days:33,late:1,exc:1},conduct:'Very good',effort:'Good'}}`; `{m9b:{M:13.9,…,PE:15.2}}` | 57 | ties Omar to the S/P data |
| hwList | 1462 | `{m9b:[{id:'h1',title,due:12,max:10,file:'p84',info}],m9a:[2],m10:[1]}`; `subs[]` generated @1470 `{st:'on'\|'late'\|null,mark,fb,ret}` | 58, 60, 61 | Omar overrides @1475 |
| CD_TYPES / CD_CATS | 1484 / 1485 | `['Positive','Concern','Warning','Detention']`; 6 categories | 70, 71 | |
| conductNotes (let) | 1489 | 10 `{id,cls:'m9b',si:5,type:'Positive',cat,text,d:16,notify:false,by:'Ms. Khoury'}` | 70, 71 | `si` = roster index |
| CHAPTERS | 1504 | per-class chapter options | 66 | |
| lessons (let) | 1505 | 12 `{id,cls,d,p:'P2',ch,content,hw,status:'missing'\|'logged',rev?}` | 04, 62, 65, 66 | |
| AG_WEEKS / AG_NOW / AG_TIME / AG_END | 1523 / 1524 | `[9,16,23]`; `{d:16,min:581}` | 62 | |
| AG_TT / AG_SUBJ / AG_TCH | 1526 / 1527 / 1528 | the EB9 B timetable plus names | 62 | |
| AG_TOPIC / AG_CLIP | 1530 / 1538 | `{9:[7 topics]…}`; `{'13\|P1':1,…}` | 62 | |
| agHw (let) | 1539 | 9 `{cls,t,s:'M',given:10,due:12,hw?:'h1'}` | 62 | |
| agNotes (let) | 1549 | `{'m9b\|9':[note]…}` | 62, 63 | |
| agRemarks (let) | 1559 | 4 `{id,cls,d,si:4,by,type,text}` | 62, 63 | |
| AG_SIGNED / AG_OMAR / AG_PNOTE | 1565 / 1566 / 1567 | `{9:26,…,16:9}` (signed out of 28); Omar's times and notes; `{'2\|11':'Lina had a fever…'}` | 62, 64 | other signatures are generated (agSig @1586) |
| examDays | 1615 | 7 `{d:26,m:'Nov',items:[{t:'08:00 – 10:00',k:'Fr',subj,cls:'EB9 A & B',room:'Hall A'}]}` | 19 | |
| duties (let) | 1624 | 3 `{id:'d1',d:26,m:'Nov',t,room,exam:'EB9 French',co:'Ms. Lara Zein',note,swap:false}` | 72, 74 | |
| paperStatus | 1629 | `'pending'` | 73 | becomes 'uploaded'; paper is sent to Mrs. Nada Frem |
| DUE_DAYS / LL_DAYS | 2213 / 2453 | `[17,18,19,20,23,24,25]`; `[16,13,12,11,10,9,6]` | 59 / 65 | |
| (inline) inbox | 1830–1833 | 4 threads: Mr. Haddad, Mrs. Aoun (2 unread), Omar Haddad (student), Al-Arz Administration | 08 | |

## i18n tables (not seed data)

| File | Name | Line | Languages / shape |
|---|---|---|---|
| student | LANGS | 531 | ar, fr, en (`{code,native,sub}`), the same in all 3 files (P @524, T @569) |
| student | I18N_SRC → I18N | 533 → 692 | `[en,fr,ar]` tuples, built into `I18N.fr/ar` |
| student | I18P | 694 | regex patterns `[/re/,fr,ar]` |
| student | EN_DF/EN_D3, EN_MF/EN_M3, AR_D/AR_M, DLOC | 779–782 | en/ar/fr day and month names (Arabic uses Lebanese months) |
| student | TITLES, DOC_L, ACT_TXT | 798, 1093, 2127 | Mr/Ms/Dr in fr/ar; document labels en/fr/ar; language action sheet |
| parent | D → I18N | 530 → 1232 | `"en":[fr,ar]` |
| parent | P | 1099 | regex patterns `[re,fr,ar]` |
| parent | DT, TITLES, DOC_L, ACT_TXT | 1236, 1264, 1820, 3188 | date tokens; titles; doc labels; action sheet |
| teacher | I18N | 573 | `fr:{en:fr}` @574, `ar:{en:ar}` @575 |
| teacher | I18N_P | 576 | patterns, fr @577 / ar @578 |
| teacher | P (two more pattern lists) | 1375, 1402 | `[en,fr,ar]` |
| teacher | D_SHORT/D_FULL, M_SHORT/M_FULL, DATE_L, WD_SHORT, TITLES, ATT_L, DOC_L, ACT_TXT | 581, 582, 583, 589, 603, 606, 769, 2239 | `ATT_L` maps P/L/A/E to fr/ar letters |

## Demo identities (gallery and prototypes)

- **Gallery headers** (`<p class="g-who">`): teacher @1515 "Ms. Dana Khoury · Mathematics · homeroom EB9 B"; student @4072 "Omar Haddad · EB9 B (Brevet class)"; parent @4769 "Mr. Fadi Haddad · Omar (EB9 B) & Maya (EB6 A)"; languages @6593 "العربية · Français · English".
- **Student:** Omar Haddad, EB9 B, `ARZ-S-1041`, `o.haddad@alarz.edu.lb`, DOB 14 March 2012, O+, mild asthma. Report card: rank 4/28, 15.6/20 (gallery caption @2076).
- **Sibling:** Maya Haddad, EB6 A, `ARZ-S-3188`, DOB 2 June 2015, A+, peanut allergy. Homeroom Ms. Carole Abi Nader.
- **Parents:** Mr. Fadi Haddad (father, `+961 3 445 908`, `haddad.family@gmail.com` in the teacher app) and Mrs. Rania Haddad (mother, `+961 3 552 781`). Pickup: Georges Haddad (grandfather, `+961 71 330 912`). Address: Achrafieh, Beirut.
- **EB9 teachers** (TEACHERS @P1512, RC_SUBJ @T1430): Ms. Dana Khoury (Maths, room 204), Mr. Bilal Itani (Arabic, 105), Mr. Sami Daccache (French, 110), Ms. Lara Zein (English, 112), Mr. Karim Aoun (Physics & Chemistry, Lab 1; EB8 homeroom), Dr. Hana Rahal (Life & Earth Sciences, Lab 2), Ms. Rita Salameh (History/Geo/Civics, 108), Mr. Georges Nehme (PE, Gym).
- **EB6 teachers:** Ms. Joelle Nassif (Maths), Ms. Samar Hamdan (Arabic), Ms. Carole Abi Nader (French), Ms. Lara Zein (English), Dr. Hana Rahal (Sciences), Ms. Rima Sfeir (Art).
- **Staff and offices:** Mrs. Nada Frem (academic coordinator), Al-Arz Administration, Finance Office.
- **Classmates:** EB9 B roster @T695: Aya Hassan, Karim Mansour, Lina Tannous, Nour Bishara, Omar Haddad, Rana Saad, Sami Farah, Tala Aoun. EB9 A and S1 B rosters are @T705 and @T714.
- **School:** Al-Arz School (مدرسة الأرز), Lebanese curriculum, Brevet (MEHE) in June 2027. Bus 7 runs Achrafieh – Sassine – Badaro.
