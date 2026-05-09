// ─── FICHA ACADÉMICA ── Datos extraídos del Excel ───────────────────────────
// Correlativas Débiles  → necesitás tener REGULAR o mejor para APROBAR la materia
// Correlativas Fuertes  → necesitás tener APROBADA/PROMOCIONADA para CURSAR (inscribirte)

const STATUSES = [
  "No Inscripto",
  "Regular Inscripto",
  "Regular",
  "Aprobada",
  "Promocionada"
];

const STATUS_RANK = {
  "No Inscripto":    0,
  "Regular Inscripto": 1,
  "Regular":         2,
  "Aprobada":        3,
  "Promocionada":    4
};

const subjects = [
  // ── 1° Año ──────────────────────────────────────────────────────────────────
  { id:1,  year:1, name:"Filosofía",                          code:"FILO",  status:"Aprobada",          difficulty:"Baja",  debiles:[],                              fuertes:[],                   nota:7.0,  prioridad:null,    aptaRendir:false },
  { id:2,  year:1, name:"Algoritmos y Programación",          code:"AYP",   status:"Promocionada",       difficulty:"Baja",  debiles:[],                              fuertes:[],                   nota:9.0,  prioridad:null,    aptaRendir:false },
  { id:3,  year:1, name:"Álgebra",                            code:"ALG",   status:"Promocionada",       difficulty:"Media", debiles:[],                              fuertes:[],                   nota:8.0,  prioridad:null,    aptaRendir:false },
  { id:4,  year:1, name:"Cálculo I",                          code:"CAL1",  status:"Aprobada",           difficulty:"Media", debiles:[],                              fuertes:[],                   nota:7.0,  prioridad:null,    aptaRendir:false },
  { id:5,  year:1, name:"Arquitectura de Computadoras",       code:"ARQ",   status:"Aprobada",           difficulty:"Media", debiles:[],                              fuertes:[],                   nota:5.0,  prioridad:null,    aptaRendir:false },
  { id:6,  year:1, name:"Comunicación Oral y Escrita",        code:"COE",   status:"Promocionada",       difficulty:"Baja",  debiles:[],                              fuertes:[],                   nota:8.0,  prioridad:null,    aptaRendir:false },
  { id:7,  year:1, name:"Cálculo II",                         code:"CAL2",  status:"Aprobada",           difficulty:"Media", debiles:["CAL1"],                        fuertes:[],                   nota:7.0,  prioridad:null,    aptaRendir:false },
  { id:8,  year:1, name:"Álgebra Lineal",                     code:"ALGL",  status:"Aprobada",           difficulty:"Alta",  debiles:["ALG"],                         fuertes:[],                   nota:8.0,  prioridad:null,    aptaRendir:false },
  { id:9,  year:1, name:"Organización Empresarial",           code:"ORG",   status:"Promocionada",       difficulty:"Baja",  debiles:[],                              fuertes:[],                   nota:null, prioridad:null,    aptaRendir:false },

  // ── 2° Año ──────────────────────────────────────────────────────────────────
  { id:10, year:2, name:"Teología",                           code:"TEO",   status:"Promocionada",       difficulty:"Baja",  debiles:[],                              fuertes:[],                   nota:7.0,  prioridad:null,    aptaRendir:false },
  { id:11, year:2, name:"Inglés",                             code:"ING",   status:"Aprobada",           difficulty:"Baja",  debiles:[],                              fuertes:[],                   nota:7.0,  prioridad:null,    aptaRendir:false },
  { id:12, year:2, name:"Programación I",                     code:"PROG1", status:"Promocionada",       difficulty:"Alta",  debiles:["AYP","ARQ"],                   fuertes:[],                   nota:9.0,  prioridad:null,    aptaRendir:false },
  { id:13, year:2, name:"Estructuras de Datos",               code:"ED",    status:"Aprobada",           difficulty:"Alta",  debiles:["AYP"],                         fuertes:[],                   nota:5.0,  prioridad:null,    aptaRendir:false },
  { id:14, year:2, name:"Sistemas de Información I",          code:"SI1",   status:"Aprobada",           difficulty:"Media", debiles:["AYP","ORG"],                   fuertes:[],                   nota:9.0,  prioridad:null,    aptaRendir:false },
  { id:15, year:2, name:"Matemática Discreta",                code:"MD",    status:"Promocionada",       difficulty:"Baja",  debiles:["ALG","CAL1"],                  fuertes:[],                   nota:10.0, prioridad:null,    aptaRendir:false },
  { id:16, year:2, name:"Física I",                           code:"F1",    status:"Aprobada",           difficulty:"Alta",  debiles:["CAL1","CAL2"],                 fuertes:["CAL1"],             nota:4.0,  prioridad:null,    aptaRendir:false },
  { id:17, year:2, name:"Sistemas Operativos I",              code:"SO1",   status:"Aprobada",           difficulty:"Media", debiles:["ARQ","ED"],                    fuertes:[],                   nota:4.0,  prioridad:null,    aptaRendir:false },
  { id:18, year:2, name:"Base de Datos I",                    code:"BD1",   status:"Aprobada",           difficulty:"Media", debiles:["ED","SI1"],                    fuertes:[],                   nota:4.0,  prioridad:null,    aptaRendir:false },
  { id:19, year:2, name:"Física II",                          code:"F2",    status:"Aprobada",           difficulty:"Alta",  debiles:["CAL1","F1"],                   fuertes:[],                   nota:5.0,  prioridad:null,    aptaRendir:false },

  // ── 3° Año ──────────────────────────────────────────────────────────────────
  { id:20, year:3, name:"Programación II",                    code:"PROG2", status:"Aprobada",           difficulty:"Alta",  debiles:["PROG1","ED","BD1"],            fuertes:["ED"],               nota:7.0,  prioridad:null,    aptaRendir:false },
  { id:21, year:3, name:"Probabilidad y Estadística",         code:"PYE",   status:"Aprobada",           difficulty:"Alta",  debiles:["CAL1","ALGL"],                 fuertes:[],                   nota:8.0,  prioridad:null,    aptaRendir:false },
  { id:22, year:3, name:"Información y Comunicación",         code:"INF",   status:"Aprobada",           difficulty:"Media", debiles:["SO1"],                         fuertes:[],                   nota:9.0,  prioridad:null,    aptaRendir:false },
  { id:23, year:3, name:"Legislación y Gestión Ambiental",    code:"LEG",   status:"Aprobada",           difficulty:"Media", debiles:["ORG"],                         fuertes:[],                   nota:8.0,  prioridad:null,    aptaRendir:false },
  { id:24, year:3, name:"Sistemas Operativos II",             code:"SO2",   status:"Aprobada",           difficulty:"Alta",  debiles:["ED","SO1"],                    fuertes:[],                   nota:7.0,  prioridad:null,    aptaRendir:false },
  { id:25, year:3, name:"Base de Datos II",                   code:"BD2",   status:"Aprobada",           difficulty:"Media", debiles:["SI1","BD1"],                   fuertes:["SI1"],              nota:7.0,  prioridad:null,    aptaRendir:false },
  { id:26, year:3, name:"Análisis Numérico",                  code:"ANUM",  status:"Aprobada",           difficulty:"Baja",  debiles:["AYP","CAL2"],                  fuertes:[],                   nota:6.0,  prioridad:null,    aptaRendir:false },
  { id:27, year:3, name:"Redes de Computadoras",              code:"RC",    status:"Promocionada",       difficulty:"Media", debiles:["INF"],                         fuertes:[],                   nota:8.0,  prioridad:null,    aptaRendir:false },
  { id:28, year:3, name:"Ingeniería de Software I",           code:"ISW1",  status:"Regular",            difficulty:"Media", debiles:["SO1","BD1","INF","BD2"],       fuertes:[],                   nota:null, prioridad:"ALTA",  aptaRendir:true  },
  { id:29, year:3, name:"Estrategias y Habilidades Dig.",     code:"ELEC1", status:"Promocionada",       difficulty:"Baja",  debiles:["COE","ORG","BD1","INF"],       fuertes:["COE","ORG"],        nota:8.0,  prioridad:null,    aptaRendir:false },
  { id:30, year:3, name:"Servicio Comunitario",               code:"SC",    status:"Promocionada",       difficulty:"Baja",  debiles:["FILO","TEO"],                  fuertes:[],                   nota:8.0,  prioridad:null,    aptaRendir:false },

  // ── 4° Año ──────────────────────────────────────────────────────────────────
  { id:31, year:4, name:"Inteligencia Artificial",            code:"IA",    status:"Regular",            difficulty:"Media", debiles:["SI1","SO1","PROG2","PYE"],     fuertes:[],                   nota:null, prioridad:null,    aptaRendir:false },
  { id:32, year:4, name:"Sistemas de Información II",         code:"SI2",   status:"Regular Inscripto",  difficulty:null,    debiles:["SI1","SO1","BD1","PROG2","BD2","RC"], fuertes:["SI1","SO1","BD1"], nota:null, prioridad:null, aptaRendir:false },
  { id:33, year:4, name:"Ética y Profesión",                  code:"EYP",   status:"No Inscripto",       difficulty:null,    debiles:["SC"],                          fuertes:[],                   nota:null, prioridad:null,    aptaRendir:false },
  { id:34, year:4, name:"Bases de Datos III",                 code:"BD3",   status:"Regular Inscripto",  difficulty:null,    debiles:["BD1","BD2"],                   fuertes:["BD1"],              nota:null, prioridad:null,    aptaRendir:false },
  { id:35, year:4, name:"Ingeniería de Software II",          code:"ISW2",  status:"Regular Inscripto",  difficulty:null,    debiles:["ED","RC","ISW1"],              fuertes:["ED"],               nota:null, prioridad:null,    aptaRendir:false },
  { id:36, year:4, name:"Lenguajes Formales y Autómatas",     code:"LFYA",  status:"No Inscripto",       difficulty:null,    debiles:["MD","PROG2"],                  fuertes:["MD"],               nota:null, prioridad:null,    aptaRendir:false },
  { id:37, year:4, name:"Modelos y Simulación",               code:"MYS",   status:"Regular Inscripto",  difficulty:null,    debiles:["PYE","ANUM"],                  fuertes:["PYE"],              nota:null, prioridad:null,    aptaRendir:false },
  { id:38, year:4, name:"Seguridad Informática",              code:"SEG",   status:"No Inscripto",       difficulty:null,    debiles:["INF","LEG","BD2","ISW1"],      fuertes:["INF"],              nota:null, prioridad:null,    aptaRendir:false },
  { id:39, year:4, name:"Ingeniería Web (E. II)",             code:"ELEC2", status:"No Inscripto",       difficulty:null,    debiles:["PROG1","SI1","BD1","PROG2","BD2"], fuertes:["PROG1","SI1","BD1"], nota:null, prioridad:null, aptaRendir:false },
  { id:40, year:4, name:"Tópicos Avanzados en IA (E. III)",  code:"ELEC3", status:"No Inscripto",       difficulty:null,    debiles:["BD2","IA"],                    fuertes:[],                   nota:null, prioridad:null,    aptaRendir:false },
  { id:41, year:4, name:"Innovación e Investigación Tec.",    code:"IIT",   status:"No Inscripto",       difficulty:null,    debiles:["ISW1"],                        fuertes:[],                   nota:null, prioridad:null,    aptaRendir:false },

  // ── 5° Año ──────────────────────────────────────────────────────────────────
  { id:42, year:5, name:"Trabajo Final",                      code:"TF",    status:"No Inscripto",       difficulty:null,    debiles:["PROG2","SO2","RC","ISW1","IA","SI2","BD3","ISW2","LFYA"], fuertes:["PROG2","SO2","RC","ISW1"], nota:null, prioridad:null, aptaRendir:false },
  { id:43, year:5, name:"Economía para Ingenieros",           code:"ECO",   status:"No Inscripto",       difficulty:null,    debiles:["ORG","EYP"],                   fuertes:["ORG"],              nota:null, prioridad:null,    aptaRendir:false },
  { id:44, year:5, name:"Formulación y Eval. de Proy. TIC",  code:"FEPT",  status:"No Inscripto",       difficulty:null,    debiles:["SI2","IIT"],                   fuertes:[],                   nota:null, prioridad:null,    aptaRendir:false },
  { id:45, year:5, name:"Emprendedorismo",                    code:"EMP",   status:"No Inscripto",       difficulty:null,    debiles:["IIT","ECO"],                   fuertes:[],                   nota:null, prioridad:null,    aptaRendir:false },
  { id:46, year:5, name:"Dirección de Proyectos TIC",         code:"DPT",   status:"No Inscripto",       difficulty:null,    debiles:["BD2","ISW2","FEPT"],           fuertes:["BD2"],              nota:null, prioridad:null,    aptaRendir:false },
  { id:47, year:5, name:"Auditoría y Peritaje",               code:"AUD",   status:"No Inscripto",       difficulty:null,    debiles:["SO2","SEG"],                   fuertes:["SO2"],              nota:null, prioridad:null,    aptaRendir:false },
  { id:48, year:5, name:"Práctica Profesional Sup.",          code:"PPS",   status:"No Inscripto",       difficulty:null,    debiles:[],                              fuertes:[],                   nota:null, prioridad:null,    aptaRendir:false },
];
