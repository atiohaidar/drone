// Tumbuhan untuk simulator drone (Babylon.js 7, klasik, satu global: window.Tanaman).
// Perlu atlas-tanaman2.webp di folder yang sama (disusun susun_atlas.py, yang juga menulis ATLAS dan RUMPUN di bawah). Tidak ada efek samping saat dimuat.
// Semua digambar dengan thin instance, 7 lembar: inti (bagian padat pohon jauh, tanpa buang piksel, digambar paling dulu), batang, daun, kartu (tumbuhan dekat), jauh (tepi pohon jauh), padi, bayang.
// Di atas `kumpul` meter, 3 pohon atau lebih dalam satu kotak 22 m digambar sebagai satu gerombol.
(() => {
  const ATLAS = {"p_daun1":{"x":13,"y":13,"w":160,"h":466,"rgb":[0.355,0.441,0.278],"isi":0.94},"p_daun2":{"x":13,"y":505,"w":160,"h":466,"rgb":[0.364,0.451,0.286],"isi":0.854},"p_nyiur":{"x":13,"y":1489,"w":136,"h":437,"rgb":[0.268,0.337,0.155],"isi":0.53},"p_kering":{"x":175,"y":1489,"w":230,"h":318,"rgb":[0.397,0.336,0.296],"isi":0.493},"a_tinggi":{"x":199,"y":13,"w":223,"h":296,"rgb":[0.268,0.311,0.137],"isi":0.536,"luar":[0.978,0.444,0.442,0.94,0.266,1.032,0.011,0.74,0.031,0.328,0.154,0.05,0.336,0.0,0.63,0.036,0.771,0.104,0.978,0.311],"pusat":[0.473,0.34],"inti":[0.909,0.43,0.456,0.68,0.312,0.877,0.19,0.585,0.101,0.33,0.21,0.101,0.347,0.028,0.601,0.092,0.716,0.147,0.904,0.315]},"s_bambu":{"x":199,"y":942,"w":273,"h":252,"rgb":[0.295,0.343,0.156],"isi":0.611,"luar":[0.978,0.437,0.881,0.842,0.702,0.995,0.227,0.964,0.063,0.839,0.007,0.277,0.212,0.063,0.39,0.059,0.871,0.212,0.978,0.286],"pusat":[0.438,0.581],"inti":[0.892,0.46,0.817,0.804,0.652,0.916,0.255,0.914,0.12,0.799,0.138,0.37,0.246,0.141,0.401,0.176,0.733,0.329,0.938,0.308]},"a_bambu":{"x":806,"y":831,"w":273,"h":220,"rgb":[0.295,0.344,0.155],"isi":0.557,"luar":[0.919,0.764,0.842,0.882,0.688,1.0,0.293,0.985,0.118,0.914,0.025,0.443,0.048,0.305,0.559,0.042,0.671,0.06,0.979,0.288],"pusat":[0.533,0.589],"inti":[0.84,0.728,0.818,0.859,0.665,0.937,0.356,0.881,0.202,0.848,0.105,0.466,0.238,0.416,0.551,0.204,0.624,0.241,0.777,0.424]},"s_sengon":{"x":199,"y":335,"w":207,"h":282,"rgb":[0.265,0.29,0.122],"isi":0.363,"luar":[0.984,0.418,0.543,1.0,0.496,1.0,0.012,0.435,-0.001,0.317,0.254,0.018,0.345,-0.0,0.78,0.005,0.879,0.142,1.001,0.353],"pusat":[0.582,0.293],"inti":[0.582,0.293,0.582,0.293,0.582,0.293,0.582,0.293,0.582,0.293,0.582,0.293,0.582,0.293,0.582,0.293,0.582,0.293,0.582,0.293]},"s_mangga":{"x":199,"y":643,"w":282,"h":273,"rgb":[0.23,0.282,0.115],"isi":0.564,"luar":[0.916,0.693,0.676,1.0,0.472,1.0,0.206,0.791,0.092,0.612,0.05,0.321,0.131,0.058,0.631,0.032,0.861,0.174,0.926,0.444],"pusat":[0.477,0.46],"inti":[0.857,0.662,0.622,0.854,0.473,0.841,0.251,0.736,0.114,0.603,0.106,0.339,0.193,0.129,0.606,0.102,0.808,0.214,0.846,0.447],"kaki":0.172},"a_kering":{"x":951,"y":13,"w":246,"h":238,"rgb":[0.362,0.317,0.281],"isi":0.323,"luar":[0.923,0.769,0.5,1.012,0.112,0.729,0.075,0.523,0.2,0.173,0.635,0.012,0.805,0.08,0.87,0.155,0.969,0.398,0.989,0.605],"pusat":[0.543,0.401],"inti":[0.543,0.401,0.543,0.401,0.543,0.401,0.543,0.401,0.543,0.401,0.543,0.401,0.543,0.401,0.543,0.401,0.543,0.401,0.543,0.401]},"s_alang":{"x":432,"y":335,"w":241,"h":273,"rgb":[0.482,0.473,0.298],"isi":0.576,"luar":[0.718,0.955,0.458,0.997,0.22,0.952,0.031,0.692,-0.007,0.414,0.212,-0.001,0.651,0.011,0.826,0.075,0.979,0.436,1.005,0.741],"pusat":[0.488,0.533],"inti":[0.661,0.85,0.463,0.92,0.282,0.855,0.116,0.662,0.122,0.445,0.322,0.212,0.594,0.193,0.76,0.164,0.838,0.464,0.833,0.672]},"s_kelapa":{"x":448,"y":13,"w":169,"h":273,"rgb":[0.306,0.352,0.148],"isi":0.216,"luar":[0.988,0.223,0.911,0.41,0.417,1.0,0.361,1.0,0.083,0.418,0.008,0.186,0.199,0.022,0.56,0.007,0.891,0.067,0.988,0.209],"pusat":[0.317,0.24],"inti":[0.317,0.24,0.317,0.24,0.317,0.24,0.317,0.24,0.317,0.24,0.317,0.24,0.317,0.24,0.317,0.24,0.317,0.24,0.317,0.24]},"s_jambu":{"x":643,"y":13,"w":282,"h":268,"rgb":[0.236,0.297,0.088],"isi":0.476,"luar":[0.557,1.0,0.447,1.0,0.308,0.881,0.019,0.503,0.195,0.109,0.44,0.026,0.593,0.01,0.812,0.16,0.911,0.314,0.971,0.61],"pusat":[0.441,0.476],"inti":[0.509,0.784,0.445,0.812,0.33,0.812,0.123,0.496,0.268,0.218,0.44,0.18,0.576,0.063,0.719,0.239,0.781,0.359,0.789,0.564],"kaki":0.198},"s_trembesi":{"x":498,"y":942,"w":282,"h":245,"rgb":[0.31,0.32,0.146],"isi":0.522,"luar":[0.795,0.686,0.475,1.0,0.404,1.0,0.016,0.68,0.01,0.503,0.138,0.167,0.205,0.051,0.413,-0.003,0.918,0.131,1.015,0.204],"pusat":[0.449,0.406],"inti":[0.747,0.647,0.464,0.745,0.423,0.744,0.084,0.637,0.108,0.482,0.175,0.196,0.256,0.124,0.419,0.069,0.835,0.18,0.78,0.288],"kaki":0.253},"g_sengon1":{"x":507,"y":634,"w":255,"h":243,"rgb":[0.297,0.363,0.228],"isi":0.364,"luar":[0.827,0.947,0.667,1.0,0.263,1.0,0.17,0.937,0.0,0.658,0.0,0.191,0.212,0.097,0.486,0.132,0.684,0.177,0.844,0.546]},"a_terang":{"x":699,"y":307,"w":246,"h":239,"rgb":[0.238,0.301,0.081],"isi":0.451,"luar":[0.485,0.962,0.337,0.916,0.122,0.741,0.014,0.495,0.053,0.397,0.225,0.186,0.544,0.026,0.659,0.054,0.845,0.219,0.901,0.655],"pusat":[0.47,0.45],"inti":[0.48,0.813,0.376,0.78,0.211,0.666,0.137,0.483,0.08,0.401,0.266,0.23,0.529,0.112,0.643,0.088,0.739,0.284,0.772,0.594]},"a_sengon":{"x":199,"y":1220,"w":203,"h":237,"rgb":[0.269,0.298,0.123],"isi":0.429,"luar":[0.985,0.549,0.522,1.016,0.049,0.536,-0.007,0.449,0.132,0.2,0.257,0.024,0.573,-0.004,0.796,0.011,0.975,0.345,1.001,0.47],"pusat":[0.525,0.272],"inti":[0.525,0.272,0.525,0.272,0.525,0.272,0.525,0.272,0.525,0.272,0.525,0.272,0.525,0.272,0.525,0.272,0.525,0.272,0.525,0.272]},"g_bambu":{"x":788,"y":572,"w":219,"h":233,"rgb":[0.303,0.352,0.19],"isi":0.451,"luar":[0.845,0.807,0.494,1.011,0.162,0.88,0.065,0.698,0.027,0.366,0.137,0.185,0.42,-0.002,0.944,0.138,0.995,0.275,1.0,0.532]},"p_batang":{"x":971,"y":277,"w":58,"h":233,"rgb":[0.444,0.357,0.283],"isi":1.0},"kulit":{"x":431,"y":1492,"w":58,"h":233,"rgb":[0.452,0.403,0.336],"isi":1.0},"s_gelap":{"x":431,"y":1751,"w":282,"h":231,"rgb":[0.206,0.241,0.101],"isi":0.507,"luar":[0.84,0.772,0.621,1.0,0.507,1.0,0.039,0.565,0.027,0.311,0.241,0.105,0.397,0.052,0.711,0.026,0.88,0.182,0.966,0.421],"pusat":[0.598,0.418],"inti":[0.782,0.687,0.614,0.829,0.538,0.802,0.268,0.505,0.102,0.325,0.284,0.143,0.41,0.076,0.694,0.086,0.835,0.22,0.869,0.42],"kaki":0.242},"s_muda":{"x":431,"y":1220,"w":178,"h":246,"rgb":[0.325,0.396,0.141],"isi":0.324,"luar":[0.904,0.732,0.506,1.007,0.118,0.841,0.09,0.801,0.096,0.626,0.343,0.085,0.456,-0.005,0.627,0.075,0.663,0.114,0.911,0.529],"pusat":[0.301,0.669],"inti":[0.301,0.669,0.301,0.669,0.301,0.669,0.301,0.669,0.301,0.669,0.301,0.669,0.301,0.669,0.301,0.669,0.301,0.669,0.301,0.669],"kaki":0.15},"a_kelapa":{"x":635,"y":1213,"w":161,"h":228,"rgb":[0.294,0.345,0.149],"isi":0.204,"luar":[0.907,0.583,0.411,1.0,0.363,1.0,0.087,0.566,0.009,0.328,0.13,0.175,0.342,0.075,0.556,0.008,0.894,0.145,0.99,0.303],"pusat":[0.37,0.34],"inti":[0.464,0.383,0.374,0.405,0.369,0.405,0.308,0.389,0.277,0.337,0.289,0.285,0.361,0.261,0.404,0.279,0.451,0.31,0.462,0.334]},"a_pisang":{"x":739,"y":1746,"w":300,"h":225,"rgb":[0.334,0.372,0.174],"isi":0.457,"luar":[0.816,0.983,0.575,1.002,0.34,0.951,0.138,0.86,0.027,0.707,-0.001,0.304,0.38,-0.012,0.697,0.04,0.957,0.273,1.001,0.58],"pusat":[0.565,0.451],"inti":[0.645,0.62,0.568,0.631,0.388,0.845,0.321,0.684,0.41,0.525,0.403,0.409,0.48,0.239,0.618,0.286,0.693,0.393,0.697,0.49]},"a_mangga":{"x":1033,"y":536,"w":285,"h":214,"rgb":[0.254,0.322,0.099],"isi":0.556,"luar":[0.954,0.532,0.822,0.772,0.405,0.966,0.046,0.631,0.024,0.366,0.093,0.2,0.257,0.083,0.602,-0.003,0.846,0.112,0.97,0.442],"pusat":[0.496,0.484],"inti":[0.918,0.529,0.761,0.718,0.422,0.874,0.159,0.594,0.081,0.38,0.123,0.221,0.29,0.137,0.58,0.097,0.803,0.157,0.903,0.448]},"a_rindang":{"x":756,"y":1467,"w":282,"h":220,"rgb":[0.265,0.343,0.083],"isi":0.436,"luar":[0.931,0.572,0.226,0.971,0.113,0.753,0.072,0.501,0.107,0.269,0.19,0.114,0.301,0.077,0.539,0.038,0.843,0.201,0.996,0.442],"pusat":[0.346,0.42],"inti":[0.64,0.496,0.27,0.772,0.145,0.706,0.129,0.484,0.147,0.294,0.233,0.199,0.309,0.14,0.492,0.131,0.762,0.237,0.833,0.436]},"g_lebat2":{"x":1055,"y":277,"w":233,"h":214,"rgb":[0.269,0.342,0.142],"isi":0.327,"luar":[0.936,0.698,0.713,0.85,0.401,0.945,0.052,0.782,0.077,0.425,0.281,0.176,0.541,0.019,0.798,0.019,0.901,0.07,0.997,0.209]},"g_daun1":{"x":1223,"y":13,"w":233,"h":207,"rgb":[0.296,0.37,0.143],"isi":0.421,"luar":[0.925,0.791,0.533,0.952,0.155,0.996,0.047,0.884,-0.012,0.75,0.086,0.261,0.197,0.13,0.412,0.059,0.804,0.048,1.001,0.438]},"a_trembesi":{"x":1314,"y":246,"w":282,"h":202,"rgb":[0.308,0.324,0.134],"isi":0.521,"luar":[0.938,0.612,0.616,0.945,0.309,0.881,0.018,0.671,0.05,0.46,0.149,0.225,0.319,0.023,0.724,0.045,0.879,0.208,0.972,0.369],"pusat":[0.449,0.468],"inti":[0.8,0.571,0.575,0.828,0.326,0.83,0.109,0.628,0.147,0.462,0.213,0.276,0.34,0.096,0.651,0.156,0.857,0.222,0.889,0.385]},"g_daun2":{"x":1482,"y":13,"w":233,"h":199,"rgb":[0.279,0.352,0.139],"isi":0.417,"luar":[0.857,0.938,0.755,0.985,0.318,1.0,0.03,0.719,-0.005,0.488,0.169,0.133,0.296,0.035,0.507,-0.012,0.863,0.204,1.009,0.699]},"a_gelap":{"x":1344,"y":474,"w":292,"h":183,"rgb":[0.211,0.249,0.099],"isi":0.528,"luar":[0.736,0.902,0.58,0.974,0.16,0.922,0.03,0.728,0.158,0.208,0.414,0.066,0.571,0.049,0.788,0.213,0.955,0.458,1.007,0.692],"pusat":[0.515,0.489],"inti":[0.683,0.801,0.566,0.871,0.301,0.75,0.114,0.687,0.273,0.299,0.424,0.105,0.564,0.106,0.722,0.28,0.898,0.462,0.922,0.657]},"t_lebat":{"x":175,"y":1833,"w":187,"h":196,"rgb":[0.261,0.328,0.111],"isi":0.609,"luar":[0.824,0.945,0.659,1.003,0.122,0.872,0.016,0.623,0.022,0.13,0.368,0.002,0.674,0.031,0.861,0.117,0.956,0.208,0.992,0.715],"pusat":[0.447,0.395],"inti":[0.447,0.395,0.447,0.395,0.447,0.395,0.447,0.395,0.447,0.395,0.447,0.395,0.447,0.395,0.447,0.395,0.447,0.395,0.447,0.395]},"s_semak":{"x":1741,"y":13,"w":228,"h":194,"rgb":[0.279,0.349,0.13],"isi":0.487,"luar":[0.943,0.799,0.758,0.907,0.466,0.959,0.132,0.763,0.041,0.65,-0.004,0.48,0.174,0.14,0.328,0.037,0.637,-0.01,1.001,0.372],"pusat":[0.537,0.513],"inti":[0.817,0.71,0.688,0.783,0.49,0.811,0.264,0.682,0.154,0.619,0.161,0.49,0.228,0.195,0.372,0.137,0.59,0.237,0.836,0.422]},"g_daun3":{"x":1741,"y":233,"w":233,"h":190,"rgb":[0.292,0.364,0.142],"isi":0.405,"luar":[0.971,0.762,0.777,0.9,0.69,0.911,0.37,0.845,0.041,0.638,-0.003,0.262,0.302,0.0,0.609,0.0,0.939,0.372,1.005,0.563]},"t_pisang":{"x":822,"y":1077,"w":196,"h":190,"rgb":[0.325,0.396,0.224],"isi":0.434,"luar":[1.0,0.432,0.709,1.001,0.342,0.92,0.031,0.363,-0.001,0.16,0.138,0.0,0.495,0.0,0.832,0.005,0.918,0.2,1.0,0.416],"pusat":[0.497,0.376],"inti":[0.694,0.398,0.556,0.55,0.43,0.611,0.28,0.37,0.136,0.22,0.372,0.245,0.496,0.172,0.619,0.241,0.86,0.224,0.772,0.398]},"t_kelapa":{"x":1044,"y":1077,"w":196,"h":185,"rgb":[0.294,0.362,0.144],"isi":0.198,"luar":[0.995,0.422,0.913,0.751,0.765,0.935,0.567,0.996,0.122,0.881,0.003,0.558,0.122,0.092,0.5,0.004,0.791,0.065,0.995,0.411],"pusat":[0.467,0.473],"inti":[0.467,0.473,0.467,0.473,0.467,0.473,0.467,0.473,0.467,0.473,0.467,0.473,0.467,0.473,0.467,0.473,0.467,0.473,0.467,0.473]},"g_lebat1":{"x":1105,"y":776,"w":233,"h":184,"rgb":[0.268,0.348,0.129],"isi":0.402,"luar":[0.892,0.856,0.595,1.003,0.237,0.931,0.008,0.685,0.022,0.227,0.262,0.033,0.449,-0.001,0.657,0.071,0.91,0.212,1.003,0.678]},"a_lebat":{"x":1612,"y":861,"w":285,"h":172,"rgb":[0.258,0.307,0.116],"isi":0.526,"luar":[0.975,0.659,0.841,0.808,0.618,0.884,0.27,0.957,0.13,0.802,0.054,0.635,0.062,0.278,0.352,0.033,0.824,0.195,0.975,0.435],"pusat":[0.391,0.503],"inti":[0.917,0.643,0.75,0.746,0.553,0.776,0.298,0.853,0.191,0.732,0.131,0.604,0.178,0.357,0.361,0.144,0.725,0.265,0.911,0.443]},"t_sengon":{"x":1364,"y":683,"w":196,"h":178,"rgb":[0.283,0.316,0.13],"isi":0.526,"luar":[0.857,0.826,0.679,1.003,0.413,0.921,0.028,0.727,-0.002,0.461,0.122,0.091,0.399,-0.008,0.653,0.027,0.97,0.304,1.005,0.621],"pusat":[0.584,0.368],"inti":[0.702,0.565,0.625,0.64,0.509,0.61,0.274,0.568,0.283,0.416,0.38,0.246,0.473,0.143,0.635,0.119,0.814,0.33,0.788,0.49]},"a_semak":{"x":1065,"y":1700,"w":209,"h":177,"rgb":[0.329,0.279,0.18],"isi":0.471,"luar":[0.783,1.013,0.453,0.88,0.12,0.583,0.06,0.383,0.104,0.102,0.245,0.022,0.531,0.028,0.761,0.22,0.9,0.39,1.019,0.609],"pusat":[0.62,0.528],"inti":[0.73,0.856,0.499,0.783,0.339,0.559,0.146,0.405,0.237,0.211,0.267,0.052,0.566,0.223,0.737,0.271,0.848,0.415,0.864,0.578]},"r_hijau":{"x":1300,"y":1700,"w":349,"h":136,"rgb":[0.221,0.356,0.095],"isi":0.386},"r_kuning":{"x":1675,"y":1235,"w":349,"h":136,"rgb":[0.443,0.397,0.193],"isi":0.369},"r_anakan":{"x":1065,"y":1903,"w":349,"h":127,"rgb":[0.239,0.377,0.102],"isi":0.305},"r_rumput":{"x":1675,"y":1397,"w":349,"h":109,"rgb":[0.315,0.359,0.17],"isi":0.272},"g_sengon2":{"x":1410,"y":1235,"w":233,"h":108,"rgb":[0.301,0.365,0.23],"isi":0.419,"luar":[0.863,0.704,0.615,0.941,0.44,0.973,0.0,0.789,0.0,0.352,0.05,0.186,0.248,0.052,0.543,-0.009,0.836,0.433,0.872,0.624]},"r_semai":{"x":1675,"y":1532,"w":349,"h":87,"rgb":[0.289,0.401,0.144],"isi":0.133},"r_jerami":{"x":1675,"y":1645,"w":349,"h":66,"rgb":[0.447,0.37,0.266],"isi":0.178},"h_0":{"x":1662,"y":449,"w":320,"h":180,"rgb":[0.197,0.219,0.113],"isi":0.599,"luar":[0.854,0.958,0.445,0.991,0.219,0.972,0.001,0.886,0.02,0.58,0.113,0.339,0.644,0.044,0.764,0.044,0.922,0.388,1.016,0.853],"pusat":[0.452,0.653],"inti":[0.654,0.806,0.446,0.944,0.268,0.904,0.056,0.857,0.042,0.583,0.256,0.472,0.565,0.294,0.577,0.408,0.629,0.553,0.966,0.835]},"h_1":{"x":1662,"y":655,"w":320,"h":180,"rgb":[0.205,0.225,0.119],"isi":0.562,"luar":[0.972,0.821,0.836,0.951,0.412,0.978,0.154,0.96,0.015,0.888,0.009,0.609,0.085,0.379,0.342,0.231,0.753,0.256,0.996,0.442],"pusat":[0.639,0.619],"inti":[0.954,0.81,0.815,0.916,0.466,0.893,0.215,0.918,0.086,0.857,0.059,0.61,0.119,0.393,0.453,0.376,0.746,0.278,0.873,0.504]},"h_2":{"x":1064,"y":1288,"w":320,"h":180,"rgb":[0.215,0.238,0.121],"isi":0.618,"luar":[0.839,0.927,0.662,0.989,0.159,0.967,0.021,0.83,0.006,0.585,0.074,0.342,0.226,0.128,0.691,0.062,0.956,0.418,1.014,0.813],"pusat":[0.377,0.553],"inti":[0.81,0.904,0.602,0.897,0.19,0.909,0.033,0.821,0.047,0.581,0.163,0.404,0.266,0.242,0.54,0.297,0.693,0.479,0.962,0.792]},"h_3":{"x":1064,"y":1494,"w":320,"h":180,"rgb":[0.205,0.221,0.119],"isi":0.649,"luar":[0.979,0.903,0.539,0.984,0.175,0.961,0.018,0.871,0.006,0.485,0.179,0.083,0.611,0.117,0.852,0.255,0.961,0.514,0.991,0.724],"pusat":[0.408,0.542],"inti":[0.944,0.881,0.516,0.906,0.221,0.877,0.046,0.847,0.087,0.497,0.232,0.189,0.573,0.198,0.742,0.326,0.943,0.515,0.935,0.707]},"h_4":{"x":1266,"y":986,"w":320,"h":180,"rgb":[0.207,0.226,0.121],"isi":0.621,"luar":[0.988,0.78,0.946,0.903,0.73,0.978,0.209,0.965,0.013,0.881,0.013,0.618,0.254,0.057,0.388,0.03,0.797,0.272,0.988,0.456],"pusat":[0.452,0.547],"inti":[0.967,0.771,0.881,0.856,0.69,0.917,0.24,0.911,0.067,0.84,0.192,0.589,0.313,0.204,0.399,0.115,0.71,0.342,0.946,0.463]},"a_ranggas":{"x":515,"y":1492,"w":215,"h":228,"rgb":[0.267,0.257,0.134],"isi":0.36,"luar":[0.789,0.489,0.519,1.0,0.221,1.0,0.144,0.882,0.015,0.545,0.126,0.342,0.296,0.121,0.553,0.036,0.66,0.127,0.804,0.324],"pusat":[0.467,0.353],"inti":[0.725,0.462,0.487,0.6,0.331,0.711,0.266,0.682,0.173,0.478,0.205,0.345,0.318,0.149,0.542,0.076,0.632,0.16,0.749,0.329]},"s_ilalang":{"x":1612,"y":1059,"w":273,"h":150,"rgb":[0.468,0.45,0.245],"isi":0.441,"luar":[0.908,0.633,0.816,0.917,0.602,1.007,0.337,0.973,0.176,0.92,0.036,0.458,0.073,0.242,0.367,0.0,0.663,0.0,0.943,0.34],"pusat":[0.518,0.597],"inti":[0.518,0.597,0.518,0.597,0.518,0.597,0.518,0.597,0.518,0.597,0.518,0.597,0.518,0.597,0.518,0.597,0.518,0.597,0.518,0.597]},"s_belukar":{"x":1440,"y":1862,"w":300,"h":120,"rgb":[0.285,0.316,0.133],"isi":0.607,"luar":[0.918,0.967,0.207,0.958,0.077,0.872,0.009,0.599,0.067,0.357,0.31,0.058,0.431,0.016,0.728,0.054,0.853,0.267,0.991,0.768],"pusat":[0.655,0.471],"inti":[0.869,0.875,0.416,0.73,0.111,0.848,0.093,0.582,0.26,0.394,0.464,0.242,0.515,0.187,0.715,0.132,0.814,0.307,0.84,0.634]},"p_sobek":{"x":13,"y":997,"w":160,"h":466,"rgb":[0.38,0.454,0.289],"isi":0.786},"rinci":{"x":1923,"y":861,"w":102,"h":102,"rgb":[0.5,0.5,0.5],"isi":1.0}};
  const RUMPUN = {"r_semai":[[0.0,0.2006],[0.2006,0.4011],[0.3754,0.5931],[0.5931,0.8166],[0.8023,1.0]],"r_anakan":[[0.0,0.2006],[0.1891,0.3954],[0.3954,0.6017],[0.5989,0.8052],[0.7937,1.0]],"r_hijau":[[0.0,0.1662],[0.1662,0.3381],[0.3324,0.4986],[0.4986,0.6705],[0.6676,0.8338],[0.8338,1.0]],"r_kuning":[[0.0,0.1633],[0.1633,0.3352],[0.3324,0.4986],[0.4957,0.6619],[0.6619,0.8338],[0.8281,1.0]],"r_jerami":[[0.0,0.2006],[0.2006,0.4011],[0.4011,0.6017],[0.596,0.7966],[0.7966,1.0]],"r_rumput":[[0.0,0.2521],[0.2436,0.4957],[0.4957,0.7479],[0.7479,1.0]]};
  const S = 2048, BIL = 16, KS = 10, LB = 4 + KS; // sisi atlas; 16 angka per instance; sudut segi luar; lebar tabel
  // ---------- jenis ----------
  // jauh: [samping, serong dari atas, tegak dari atas], lebar masing-masing dalam meter, tinggi pusat tajuk (bagian dari tinggi samping).
  // Warna gumpalan dekat disamakan dengan warna rata-rata foto jauhnya, jadi pergantiannya tidak terlihat.
  const JENIS = {
    mangga: { sel: ['s_mangga', 'a_mangga', 't_lebat'], l: [10.5, 11, 10.5], tajuk: { bentuk: 'kubah', r: 5, y: 5.9, t: 3.7, n: 96, g: ['g_lebat1', 'g_daun1', 'g_lebat2', 'g_daun2'], uk: 1.14 }, batang: [.34, 3.6, 2] },
    gelap: { sel: ['s_gelap', 'a_gelap', 't_lebat'], l: [11.5, 12, 11.5], tajuk: { bentuk: 'kubah', r: 5.6, y: 6.1, t: 3.3, n: 102, g: ['g_lebat2', 'g_lebat1', 'g_daun2'], uk: 1.18 }, batang: [.36, 4, 2] },
    lebat: { sel: ['s_mangga', 'a_lebat', 't_lebat'], l: [12, 13.5, 12.5], tajuk: { bentuk: 'kubah', r: 6, y: 7, t: 4.2, n: 112, g: ['g_lebat2', 'g_daun2', 'g_lebat1'], uk: 1.25 }, batang: [.4, 4.4, 2] },
    terang: { sel: ['s_jambu', 'a_terang', 't_lebat'], l: [8, 7.4, 7.6], tajuk: { bentuk: 'kubah', r: 3.7, y: 4.9, t: 2.8, n: 71, g: ['g_lebat1', 'g_daun1', 'g_daun3'], uk: 0.95 }, batang: [.24, 3, 2] },
    rindang: { sel: ['s_jambu', 'a_rindang', 't_lebat'], l: [10.5, 12, 11], tajuk: { bentuk: 'kubah', r: 5.4, y: 5.7, t: 3.1, n: 93, g: ['g_lebat1', 'g_daun1', 'g_daun2'], uk: 1.14 }, batang: [.32, 3.8, 3] },
    trembesi: { sel: ['s_trembesi', 'a_trembesi', 't_lebat'], l: [14, 14, 13.5], tajuk: { bentuk: 'payung', r: 6.6, y: 7.4, t: 2.8, n: 115, g: ['g_lebat1', 'g_sengon1', 'g_daun2'], uk: 1.22 }, batang: [.42, 5, 4] },
    tinggi: { sel: ['a_tinggi', 'a_lebat', 't_lebat'], l: [8.6, 9.6, 8], tajuk: { bentuk: 'kolom', r: 3.6, y: 8, t: 5.6, n: 99, g: ['g_daun2', 'g_lebat2', 'g_daun1'], uk: 1.06 }, batang: [.32, 5, 2] },
    muda: { utuh: 1, sel: ['s_muda', 's_muda', 't_lebat'], l: [3.7, 3.7, 3.2], tajuk: { bentuk: 'tunas', r: 1.6, y: 2.9, t: 2, n: 34, g: ['g_daun1', 'g_daun3', 'g_daun2'], uk: 0.56 }, batang: [.075, 5, 3] },
    sengon: { utuh: 1, rgb: [.26, .32, .16], sel: ['s_sengon', 'a_sengon', 't_sengon'], l: [12, 12, 11.5], tajuk: { bentuk: 'lapis', r: 5.4, y: 10.4, t: 3.6, n: 70, g: ['g_sengon1', 'g_sengon2', 'g_sengon1'], uk: 1.29 }, batang: [.24, 9, 7] },
    bambu: { sel: ['s_bambu', 'a_bambu', 'a_bambu'], l: [9.5, 10.5, 10], tajuk: { bentuk: 'bambu', r: 4.2, y: 6.5, t: 4.6, n: 99, g: ['g_bambu'], uk: 1.18 }, batang: [.05, 6, 14] },
    pisang: { w: [.87, 1, .86], sel: ['s_pisang', 'a_pisang', 't_pisang'], l: [7, 7.2, 7], pisang: 1 },
    kelapa: { utuh: 1, sel: ['s_kelapa', 'a_kelapa', 't_kelapa'], l: [7.4, 7.4, 7.4], kelapa: 1 },
    kering: { sel: ['a_kering', 'a_kering', 'a_kering'], l: [8.6, 8.6, 8.6], polos: 1 },             // gundul: digambar dari dahan bercabang, bukan foto
    semak: { sel: ['s_semak', 's_semak', 's_semak'], l: [3.7, 3.6, 3.6], tajuk: { bentuk: 'semak', r: 1.65, y: .62, t: .8, n: 26, g: ['g_daun1', 'g_daun2', 'g_daun3', 'g_lebat1'], uk: .5 } },
    semakkering: { rgb: [.25, .235, .12], sel: ['a_semak', 'a_semak', 'a_semak'], l: [3.4, 3.4, 3.4], tajuk: { bentuk: 'semak', r: 1.5, y: .7, t: .7, n: 17, g: ['g_daun1', 'g_daun2', 'g_daun3'], uk: .47 } },
    ranggas: { sel: ['a_ranggas', 'a_ranggas', 'a_ranggas'], l: [8, 8, 8], polos: 1 },                  // tinggal sebagian daun, cokelat kusam
    ilalang: { w: [.80, .76, .74], sel: ['s_ilalang', 's_ilalang', 's_ilalang'], l: [3.6, 3.6, 3.6], polos: 1 },
    belukar: { w: [.86, .82, .84], sel: ['s_belukar', 's_belukar', 's_belukar'], l: [6.2, 6.2, 6.2], polos: 1 },            // semak bawah lebar untuk kaki sabuk pohon
    alang: { w: [.74, .70, .70], sel: ['s_alang', 's_alang', 's_alang'], l: [2.7, 2.7, 2.7], polos: 1 },
  };
  const NAMA = Object.keys(JENIS), IDX = {}; NAMA.forEach((n, i) => IDX[n] = i);
  const PADI = ['r_semai', 'r_anakan', 'r_hijau', 'r_kuning', 'r_jerami', 'r_rumput'];
  const TINGGI_PADI = [.22, .3, .42, .7, .18, .42], WARNA_PADI = [[1.72, 1.3, 2.0], [1.85, 1.27, 2.4], [1.62, 1.27, 1.9], [1.05, 1, .95], [1, 1, 1], [1.12, 1.08, 1.1]];

  const rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const kotak = n => { const k = ATLAS[n]; return k || null; };
  const uv = n => { const k = kotak(n) || kotak('a_terang'); return [k.x / S, k.y / S, k.w / S, k.h / S]; };

  // ---------- shader ----------
  // Foto sudah berupa warna layar, jadi cahaya tambahan dibuat lembut dan kabut dicampur di warna layar, rumus dan nama uniform sesuai KONTRAK.
  // Tingkat kecil tekstur dihitung di vertex (lembar selalu menghadap kamera), jadi cukup textureLod: satu ambil murah tanpa turunan dan tanpa anisotropi.
  const UMUM = `precision highp float;
uniform vec3 eye,sunDir,kabut;uniform float haze,fogD,fogK,cahaya,terang,fokus;uniform vec2 dekat;uniform float time,angin;
float jernih(vec3 p){float d=length(p-eye);return exp(-d*(haze+fogD*exp(-fogK*max(p.y,0.))));}`;
  // Cahaya (cahaya.js) boleh tidak ada: cadangan ini membuat semuanya terang penuh. teduhPohon: r = meter ke arah matahari supaya tajuk tidak menggelapkan dirinya sendiri.
  // lawan = 0..1 kamera melihat ke arah matahari (v = arah dari benda ke mata); daun di pucuk lalu tembus cahaya kuning kehijauan dan sisi dalam lebih gelap kebiruan.
  const teduhGL = () => (window.Cahaya ? Cahaya.GLSL_INTI : 'float caTeduh(vec3 p,vec3 n){return 1.;}float caRimbun(vec3 p,float r){return 1.;}float caBuka(vec3 p){return 1.;}vec3 caKali(float t,float l){return vec3(1.);}') + `
vec3 teduhPohon(vec3 p,float r){return caKali(caRimbun(p,r),mix(1.,caBuka(p),.6));}
float lawan(vec3 v){return smoothstep(.05,.62,-dot(v,sunDir));}
vec3 tembusDaun(float l,float pucuk){return mix(vec3(1.),mix(vec3(.74,.78,.84),vec3(1.26,1.27,.84),pucuk),l);}
`;
  // foto agak rata: gelap di sela daun ditambah, ujung daun yang kena cahaya dinaikkan sedikit
  const DALAM = 'vec3 dalam3(vec3 c){return c*min(.50+1.75*dot(c,vec3(.3,.55,.15)),1.25);}';
  // tepi daun: alpha ditajamkan selebar satu piksel; dipakai alpha-to-coverage bila MSAA menyala, kalau tidak dibuang di .5
  // memudar = daun menipis mengikuti gelap terang fotonya sendiri, bukan titik-titik saringan di layar
  const TEPI = `precision highp float;uniform sampler2D atlas;uniform float lembut;
float pudar(float a,float k,vec3 t){if(k>=1.)return a;float g=smoothstep(.04,.5,dot(t,vec3(.3,.55,.15)));k=k*1.2-.1;if(lembut<.5){if(g>=k)discard;return a;}a=min(a,clamp((k-g)*5.+.5,0.,1.));if(a<.06)discard;return a;}
float tepi(float a,float px){a*=1.+min(px*.06,.55);if(lembut>.5){a=clamp((a-.5)/max(fwidth(a),.08)+.5,0.,1.);if(a<.06)discard;return a;}if(a<.5)discard;return 1.;}`;
  const TABEL = `uniform highp sampler2D tabel;vec4 tb(int k,int b){return texelFetch(tabel,ivec2(k,b),0);}`;

  // foto jauh yang diperbesar melewati titiknya (kira-kira 20 sampai 55 m) diberi corak daun kecil dari potongan `rinci`: x,y letak, z kuat, w tingkat kecil tekstur
  const KR = ATLAS.rinci, LEBAR_RINCI = 1.3, RINCI = `varying highp vec4 vD;float rinci(){if(vD.z<=0.)return 0.;vec2 q=abs(fract(vD.xy*.5)*2.-1.);return (textureLod(atlas,vec2(${((KR.x + .5) / S).toFixed(6)},${((KR.y + .5) / S).toFixed(6)})+q*vec2(${((KR.w - 1) / S).toFixed(6)},${((KR.h - 1) / S).toFixed(6)}),vD.w).r-.5)*vD.z;}`;
  // pohon jauh dan gerombol. world0 kaki+skala, world1 warna+baris tabel, world2 acak, tanda (1 balik, 2 polos, 4 rapat, 8 tanpa corak daun), lebar, batas jarak; world3 pusat gerombol + cara (0 sendiri, 1 anggota, 2 gerombol, 3 gerombol tetap)
  // position.x = nomor sudut, position.y = 0 segi luar, 1 inti, 2 pusat. Saat memudar atau berganti sudut pandang inti mengecil jadi titik dan lembar tepi menutup semuanya.
  const jauhVS = inti => `${inti ? '#define INTI\n' : ''}${UMUM}${teduhGL()}${TABEL}
attribute vec3 position;
#include<instancesDeclaration>
uniform mat4 viewProjection;uniform float kumpul,tajam;varying vec4 vU;varying vec4 vQ;varying vec3 vT;varying vec3 vS;varying vec3 vL;varying highp vec4 vD;
vec3 ukur(vec4 A,bool r){return vec3(A.x,r&&A.w>=0.?(A.y*.47+A.z)/(1.-A.w):A.y,A.y*.5);}
void main(){gl_Position=vec4(2.,2.,2.,1.);vec3 c=world0.xyz;float s=world0.w,cara=world3.w,lb=world2.z;int id=int(world1.w+.5),fl=int(world2.y+.5);bool rapat=(fl&4)==4;float sg=(fl&1)==1?-1.:1.;
vec3 d=eye-(c+vec3(0.,3.*s,0.));float jarak=length(d),k=(fl&2)==2||cara>1.5?1.:smoothstep(dekat.x,(dekat.x+dekat.y)*.5,jarak);k*=1.-smoothstep(world2.w*.8,world2.w,jarak);
if(cara>.5&&cara<2.5){float e=distance(eye,world3.xyz)/kumpul;k*=cara<1.5?1.-smoothstep(1.08,1.16,e):smoothstep(1.,1.08,e);}if(k<=0.)return;
vec3 pd=d/jarak;float e=asin(clamp(pd.y,-1.,1.))*57.29578+(world2.x-.5)*7.;
// dua pandangan yang bertetangga: samping -> serong -> tegak
float m=smoothstep(15.6,18.,e),a2=smoothstep(56.5,59.5,e);int va=id,vb=id+1;if(a2>0.){va=id+1;vb=id+2;m=a2;}if(cara>1.5){va=vb=id;m=0.;}
bool campur=m>0.&&m<1.;int v=m>=1.?vb:va,i=int(position.x+.5);
#ifdef INTI
if(k<1.||campur||tb(2,v).w<.5)return;
#endif
vec4 A=tb(1,va),B=tb(1,vb),ka=tb(0,va),kb=tb(0,vb);vec3 ua=ukur(A,rapat&&va==id),ub=ukur(B,rapat&&vb==id);float y0=mix(A.z,B.z,m);vec2 q,w;
if(campur){float g=float(i)*${(6.2831853 / KS).toFixed(6)};vec2 o=vec2(cos(g),sin(g));o*=min(1./max(abs(o.x),abs(o.y)),1.22);if(position.y>.5)o=vec2(0.);float at=max(ua.z,ub.z),bw=min(ua.z-ua.y,ub.z-ub.y);w=vec2(o.x*max(ua.x,ub.x)*.5,mix(bw,at,o.y*.5+.5));}
else{vec4 P=tb(4+i,v);q=position.y<.5?P.xy:position.y>1.5||k<1.?tb(3,v).xy:P.zw;vec4 V=m>=1.?B:A;vec3 uv=m>=1.?ub:ua;if(rapat&&v==id)q.y=min(q.y,1.-V.w);w=vec2((q.x-.5)*uv.x*sg,uv.z-q.y*uv.y);}
vec3 r=normalize(vec3(pd.z,0.,-pd.x)+vec3(1e-4,0.,0.)),u=cross(pd,r);vec3 uk=m<.5?ua:ub;vec2 n2=vec2(w.x/uk.x,(w.y-uk.z)/uk.y+.5)*2.;
vec3 p=c+vec3(0.,y0*s,0.)+(r*w.x*lb+u*w.y)*s;float ay=max(n2.y*.5+.5,0.);if(cara<1.5)p+=r*sin(time*1.1+c.x*.31+c.z*.23)*angin*.10*ay*ay*s;
vQ=vec4(w.x*sg/ua.x+.5,(ua.z-w.y)/ua.y,w.x*sg/ub.x+.5,(ub.z-w.y)/ub.y);vU=vec4(ka.xy+vQ.xy*ka.zw,kb.xy+vQ.zw*kb.zw);
float fk=${S}.*jarak/(fokus*s);vec2 pa=fk*sqrt(vec2(ka.z/(ua.x*lb)*ka.w/ua.y,kb.z/(ub.x*lb)*kb.w/ub.y));vL=vec3(max(log2(pa*tajam),0.),1.414*(m>=1.?pa.y:pa.x));if(m>=1.){vU.xy=vU.zw;vL.x=vL.y;}
float lr=log2(${(KR.w / LEBAR_RINCI).toFixed(1)}*jarak/fokus);vD=vec4((w*vec2(lb,1.)*s+c.xz)/${LEBAR_RINCI},(fl&10)>0||cara>1.5?0.:1.-smoothstep(1.,2.2,lr),max(lr,0.));
vec3 n=normalize(r*n2.x*1.1+u*n2.y*.9+pd*.55+vec3(0.,.15,0.));float g=smoothstep(-1.05,.35,n2.y+.25*m),lw=lawan(pd);
vT=world1.xyz*mix(tb(2,va).rgb,tb(2,vb).rgb,m)*terang*(1.+cahaya*(dot(n,sunDir)*.5-.12))*(cara>1.5?mix(.86,1.03,g):rapat?mix(.34,1.04,g):(fl&10)>0?mix(.84,1.02,g):mix(.56,1.04,g))*tembusDaun(lw*(id==${IDX.kering*3}?.35:1.),smoothstep(-.15,1.,n2.y))*mix(vec3(1.),(fl&2)==2?vec3(.97):vec3(.97,.98,1.10)*(1.-.2*lw),smoothstep(70.,420.,jarak))*mix(.84,1.10,smoothstep(60.,420.,jarak));
vT*=teduhPohon(p,(cara>1.5?7.:B.x*.62)*s+1.);float f=jernih(p)*exp(-.0004*lw*max(jarak-90.,0.));vT*=f;vS=vec3(campur?m:0.,k,1.-f);
// kedalaman digeser sedikit ke arah kamera supaya kaki tajuk tidak terpotong lereng
gl_Position=viewProjection*vec4(p,1.);vec4 z=viewProjection*vec4(p+pd*min((cara>1.5?5.:B.x*.2)*s,jarak*.3),1.);gl_Position.z=z.z/z.w*gl_Position.w;}`;
  const jauhFS = `${TEPI}${RINCI}${DALAM}uniform vec3 kabut;varying vec4 vU;varying vec4 vQ;varying vec3 vT;varying vec3 vS;varying vec3 vL;
float dalam(vec2 q){vec2 e=step(abs(q-.5),vec2(.5));return e.x*e.y;}
#define AMBIL2 (vS.x<=0.?1.:2.)
void main(){vec4 t=textureLod(atlas,vU.xy,vL.x);float a,m=vS.x,rc=rinci();if(m<=0.)a=tepi(t.a+rc*4.*t.a*(1.-t.a),vL.z);
else{vec4 q=textureLod(atlas,vU.zw,vL.y);t.a=clamp(t.a*dalam(vQ.xy)*2.2*(1.-m),0.,1.);q.a=clamp(q.a*dalam(vQ.zw)*2.2*m,0.,1.);a=max(t.a,q.a);t.rgb=(t.rgb*t.a*(1.-m)+q.rgb*q.a*m)/max(t.a*(1.-m)+q.a*m,.001);if(a<(lembut>.5?.12:.5))discard;if(lembut<.5)a=1.;}
gl_FragColor=vec4(dalam3(t.rgb)*(1.+rc*1.7)*vT+kabut*vS.z,pudar(a,vS.y,t.rgb));}`;
  const intiFS = `precision highp float;uniform sampler2D atlas;uniform vec3 kabut;varying vec4 vU;varying vec3 vT;varying vec3 vS;varying vec3 vL;${RINCI}${DALAM}void main(){gl_FragColor=vec4(dalam3(textureLod(atlas,vU.xy,vL.x).rgb)*(1.+rinci()*1.7)*vT+kabut*vS.z,1.);}`;

  // kartu gumpalan daun: selalu menghadap kamera di pusatnya sendiri, bentuknya segi luar potongan foto
  // world0 pusat+setengah lebar, world1 arah luar+teduh, world2 warna+perbandingan tinggi, world3 pohon xyz + nomor kotak + 64*urutan jarang (pecahan = putaran)
  const JARANG = `float jarang(float d,float r,float s){float q=mix(1.,s,smoothstep(8.,24.,d));return 1.-smoothstep(q,q+.12,r);}`;
  const kartuVS = brs => `${UMUM}${teduhGL()}${TABEL}${JARANG}
attribute vec3 position;
#include<instancesDeclaration>
uniform mat4 viewProjection;varying vec2 vU;varying vec3 vT;varying vec4 vK;
void main(){gl_Position=vec4(2.,2.,2.,1.);vec3 vP,c=world0.xyz;float dp=distance(eye,world3.xyz),k=1.-smoothstep((dekat.x+dekat.y)*.5,dekat.y,dp);if(k<=0.)return;
float f=floor(world3.w),jr=floor(f/64.),hd=jarang(dp,jr/16.,.66);if(hd<=0.)return;float s=world0.w*hd*(1.+.24*smoothstep(8.,24.,dp));int b=${brs}+int(f-jr*64.+.5);vec4 kk=tb(0,b);float a=(world3.w-f)*2.-1.;
c+=vec3(sin(time*1.3+c.x*.4+c.y*.5),0.,cos(time*1.1+c.z*.4+c.y*.3))*angin*.05*max(c.y-world3.y-1.,0.)*.35;
vec3 d=eye-c;float jk=length(d);d/=jk;vec3 r=normalize(vec3(d.z,0.,-d.x)+vec3(1e-4,0.,0.)),u=cross(d,r);a+=sin(time*1.7+c.x+c.z)*.03*angin;float ca=cos(a),sa=sin(a);vec2 z=tb(4+int(position.x+.5),b).xy,o=vec2((z.x-.5)*(world2.w<0.?-2.:2.),1.-2.*z.y),q=o*vec2(1.,abs(world2.w));
vec2 w=vec2(q.x*ca-q.y*sa,q.x*sa+q.y*ca)*s;vP=c+r*w.x+u*w.y;vU=kk.xy+z*kk.zw;float px=${S}.*kk.z*.5*jk/(s*fokus);
vec3 n=normalize(world1.xyz+(r*o.x+u*o.y)*.4+vec3(0.,.12,0.));
vT=world2.rgb*world1.w*terang*.84*(1.+cahaya*(dot(n,sunDir)*.72-.12));float lw=lawan(d);vT*=tembusDaun(lw,smoothstep(.55,1.08,world1.w))*teduhPohon(vec3(world3.x,c.y,world3.z),7.);float kb=jernih(vP);vT*=kb;vK=vec4(k,1.-kb,max(log2(px)-.4,0.),1.414*px);gl_Position=viewProjection*vec4(vP,1.);}`;
  const kartuFS = `${TEPI}${DALAM}uniform vec3 kabut;varying vec2 vU;varying vec3 vT;varying vec4 vK;
void main(){vec4 t=textureLod(atlas,vU,vK.z);float a=tepi(t.a,vK.w);gl_FragColor=vec4(dalam3(t.rgb)*vT+kabut*vK.y,pudar(a,vK.x,t.rgb));}`;

  // daun panjang (pisang, kelapa): pita 3x9 yang dilengkungkan di shader, cahaya dihitung di tiap sudut
  // world0 pangkal+panjang, world1 arah, sudut naik, lengkung, setengah lebar, world2 warna+lipatan, world3 pohon xyz + nomor kotak + 64*urutan jarang
  const daunVS = brs => `${UMUM}${teduhGL()}${TABEL}${JARANG}
attribute vec3 position;
#include<instancesDeclaration>
uniform mat4 viewProjection;varying vec2 vU;varying vec3 vT,vG;varying float vK;
void main(){gl_Position=vec4(2.,2.,2.,1.);float dp=distance(eye,world3.xyz),k=1.-smoothstep((dekat.x+dekat.y)*.5,dekat.y,dp);if(k<=0.)return;
float f=floor(world3.w),jr=floor(f/64.),nyiur=step(1.5,world2.w),hd=jarang(dp,jr/16.,.5);if(hd<=0.)return;
float t=position.y,x=position.x,L=world0.w*(.4+.6*hd),yaw=world1.x,e0=world1.y,le=world1.z,B=world1.w*hd*(1.+.2*smoothstep(8.,24.,dp));yaw+=sin(time*.9+world0.x+world0.z)*.05*angin*t;le+=sin(time*1.3+world0.x*2.)*.07*angin;
le=abs(le)<.02?.02:le;float th=e0-le*t;vec2 c=vec2(sin(e0)-sin(th),cos(th)-cos(e0))*L/le;vec3 h=vec3(cos(yaw),0.,sin(yaw)),sd=vec3(-h.z,0.,h.x),n=-h*sin(th)+vec3(0.,cos(th),0.);
float lip=fract(world2.w)*1.5*(nyiur>.5?1.:.35+.9*t);float w=nyiur>.5?B:B*mix(.06,1.,smoothstep(.07,.2,t))*(1.-.82*smoothstep(.62,1.,t)*smoothstep(.62,1.,t));
vec3 p=world0.xyz+h*c.x+vec3(0.,c.y,0.)+(sd*x*cos(lip)-n*abs(x)*sin(lip))*w;p+=n*sin(t*23.+world0.x*9.)*abs(x)*.035*L*.2;
vec4 kk=tb(0,${brs}+int(f-jr*64.+.5));float bl=fract(world3.w)>.25?1.:-1.;vU=kk.xy+vec2(x*bl*.5+.5,nyiur>.5?t:clamp((t-.1)/.9,0.,1.))*kk.zw;n=normalize(n*cos(lip)+sd*x*sin(lip));
vec3 v=normalize(eye-p);float s=dot(n,sunDir),q=dot(n,v),tembus=smoothstep(.02,-.02,s*q),kb=jernih(p);
vT=world2.rgb*terang*.86*mix(.72,1.,smoothstep(0.,.35,t))*(1.+cahaya*(abs(s)*.75-.3))*mix(vec3(1.),vec3(1.30,1.34,.70),tembus*smoothstep(.1,.8,abs(s))*.85)*teduhPohon(p,4.)*kb;vG=vec3(.075,.085,.08)*pow(max(dot(reflect(-sunDir,n*sign(q)),v),0.),12.)*(1.-tembus)*kb+kabut*(1.-kb);vK=k;gl_Position=viewProjection*vec4(p,1.);}`;
  const daunFS = `${TEPI}varying vec2 vU;varying vec3 vT,vG;varying float vK;void main(){vec4 t=texture2D(atlas,vU,-.4);float a=tepi(t.a,1.);gl_FragColor=vec4(t.rgb*vT+vG,pudar(a,vK,t.rgb));}`;

  // batang dan dahan: tabung meruncing dari a ke b
  const batangVS = brs => `${UMUM}${teduhGL()}${TABEL}
attribute vec3 position;
#include<instancesDeclaration>
uniform mat4 viewProjection;varying vec2 vU;varying vec4 vKo;varying vec3 vT;varying vec3 vK;
void main(){gl_Position=vec4(2.,2.,2.,1.);float k=1.-smoothstep((dekat.x+dekat.y)*.5,dekat.y,distance(eye,world3.xyz));if(k<=0.)return;
vec3 a=world0.xyz,b=world1.xyz,d=normalize(b-a),x=normalize(cross(d,abs(d.y)>.9?vec3(1.,0.,0.):vec3(0.,1.,0.))),y=cross(d,x);float t=position.y,g=position.x*6.2831853;vec3 n=x*cos(g)+y*sin(g),p=mix(a,b,t)+n*mix(world0.w,world1.w,t);
vKo=tb(0,${brs}+int(floor(world3.w)+.5));vU=vec2(position.x*2.,t*distance(a,b)*.4+a.x);float kb=jernih(p);vT=world2.rgb*terang*(1.+cahaya*(dot(n,sunDir)*.9-.1))*mix(1.,world2.w,t)*teduhPohon(p,6.)*kb;vK=vec3(k,1.-kb,max(log2(${S}.*.4*vKo.w*distance(eye,p)/fokus),0.));gl_Position=viewProjection*vec4(p,1.);}`;
  const batangFS = `precision highp float;uniform sampler2D atlas;uniform vec3 kabut;varying vec2 vU;varying vec4 vKo;varying vec3 vT;varying vec3 vK;
void main(){if(vK.x<1.&&fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))<1.-vK.x)discard;vec2 q=abs(fract(vU*.5)*2.-1.);gl_FragColor=vec4(textureLod(atlas,vKo.xy+(q*.96+.02)*vKo.zw,vK.z).rgb*vT+kabut*vK.y,1.);}`;

  // bayangan lembut di tanah: world0 pusat+jari-jari, world1 tinggi keempat sudut, world2 pekat, dua acak
  const bayangVS = `${UMUM}
attribute vec3 position;
#include<instancesDeclaration>
uniform mat4 viewProjection;uniform float jauhBayang;varying vec2 vU;varying float vK;
void main(){vec2 q=position.xy,h=q*.5+.5;float r=world0.w*(1.+.13*sin(position.z*2.1+world2.y*6.)+.09*sin(position.z*3.7+world2.z*6.));vec3 p=vec3(world0.x+q.x*r,mix(mix(world1.x,world1.z,h.x),mix(world1.y,world1.w,h.x),h.y),world0.z+q.y*r);float d=distance(p,eye);vK=world2.x*(1.-smoothstep(jauhBayang*.6,jauhBayang,distance(world0.xyz,eye)))*exp(-d*haze);vU=q*1.042;
p+=(eye-p)*min(.005+.10/d,.2);gl_Position=vK<=0.?vec4(2.,2.,2.,1.):viewProjection*vec4(p,1.);}`;
  const bayangFS = `precision highp float;varying vec2 vU;varying float vK;void main(){float r=max(1.-dot(vU,vU),0.);gl_FragColor=vec4(.045,.055,.03,vK*r*(1.6-.6*r));}`;

  // padi dan rumput: kisi yang ikut kamera, satu contoh = 5 rumpun sebaris, tiap rumpun satu persegi kecil yang menghadap kamera (tanpa lembar bersilang).
  // petakT = R tahap tumbuh, G acak, B kerapatan rumput liar, A petak sawah. Tinggi tanah dibaca seperti segitiga tanah.js (tiga titik), jadi aman untuk tekstur nearest.
  // Baris berkelok sama seperti garis di tanah kalau tanah.js dimuat lebih dulu.
  const padiVS = () => `${UMUM}${teduhGL()}${window.Tanah && Tanah.GLSL_BARIS || 'float barisPadi(vec2 P,vec2 t){return dot(P,t);}'}
attribute vec3 position;
#include<instancesDeclaration>
uniform mat4 viewProjection;uniform float jangkau,size,arah,adaPeta,tahap,datar;uniform vec2 geser,sela;uniform vec3 bersih;uniform highp sampler2D hT;uniform sampler2D petakT;uniform vec4 rumpun[30];uniform float tinggi[6];uniform vec3 warnaPadi[6];varying vec2 vU;varying vec3 vT;varying vec4 vK;
float hh(ivec2 i,int n){return texelFetch(hT,clamp(i,ivec2(0),ivec2(n-1)),0).r;}
float tinggiDi(vec2 w){int n=textureSize(hT,0).x;vec2 q=((w+geser)/size+.5)*float(n)-.5,f=fract(q);ivec2 g=ivec2(floor(q));float a=hh(g,n),b=hh(g+1,n);return f.x>f.y?mix(a,hh(g+ivec2(1,0),n),f.x-f.y)+(b-a)*f.y:mix(a,hh(g+ivec2(0,1),n),f.y-f.x)+(b-a)*f.x;}
void main(){gl_Position=vec4(2.,2.,2.,1.);float ca=cos(arah),sa=sin(arah);mat2 R=mat2(ca,sa,-sa,ca);vec2 ey=eye.xz*R,g=world0.xy+floor(ey/sela)*sela+vec2((position.z-2.)*.2*sela.x,0.);
if(length(g-ey)>jangkau)return;vec4 ac=fract(sin(vec4(dot(g,vec2(12.9,78.2)),dot(g,vec2(39.3,11.1)),dot(g,vec2(73.1,52.2)),dot(g,vec2(9.7,83.9))))*43758.5);
vec2 w=R*g;w+=R[1]*barisPadi(w,vec2(0.))*sela.y+R*((ac.xy-.5)*vec2(.05,.03));vec4 f=vec4(tahap,.5,0.,1.);if(adaPeta>.5)f=textureLod(petakT,(w+geser)/size+.5,0.);bool sawah=f.a>.5;
// tidak merata: ng = nasib petak, bn = belang 3 sampai 5 m. Petak yang nasibnya buruk punya bagian gundul dan menguning; rumput pematang tinggi rendah dan sebagian kering
float ng=fract(f.g*7.31+.13);vec2 nw=w+f.g*37.;float bn=sin(nw.x*.83+1.9*sin(nw.y*.61))*sin(nw.y*.97+1.7*sin(nw.x*.47)),bh=sin(w.x*1.9+2.*sin(w.y*1.1))*sin(w.y*2.3+1.5*sin(w.x*.9)),lem=0.;
if(sawah){if(bn+(ac.w-.5)*.3>mix(1.35,.5,smoothstep(.35,1.,ng))&&ac.z<.88)return;lem=max(smoothstep(.1,.8,-bn)*smoothstep(.45,.9,ng),smoothstep(.9,.96,ng)*.7);}else lem=smoothstep(-.2,.9,bh+.5*bn+(ac.y-.5)*.6);
int id=!sawah?5:f.r<.2?0:f.r<.49?1:f.r<.64?2:f.r<.84?3:4;if(!sawah){if(ac.z>f.b*(.55+.45*bn+.25*bh+.2))return;w+=(ac.wx-.5)*vec2(.9,.7);}
float y=adaPeta>.5?tinggiDi(w):datar;vec3 b=vec3(w.x,y,w.y),v=eye-b;float d=length(v);v/=d;
float th=jangkau*(.68+.32*ac.w),k=1.-smoothstep(th*.7,th,d),h=tinggi[id]*(id==1?mix(.8,1.2,smoothstep(.2,.49,f.r)):1.)*(sawah?(.8+.4*ac.y)*(1.-.28*lem):(.35+.85*ac.y)*(1.+.45*bn+.35*lem))*(.55+.45*k);if(k<=0.)return;if(bersih.z>0.){float lp=length(w-bersih.xy)/bersih.z;if(lp<.42)return;h*=mix(.22,1.,smoothstep(.42,1.,lp));}b.y-=h*.1;
vec4 kk=rumpun[id*5+int(position.z+.5)];float a=(ac.z-.5)*.7;vec3 r=normalize(vec3(v.z,0.,-v.x)+vec3(1e-4,0.,0.));r=normalize(vec3(r.x*cos(a)-r.z*sin(a),0.,r.x*sin(a)+r.z*cos(a)));float aw=(ac.x*.4+.85)*(id<2?.7:1.);
vec3 p=b+r*position.x*.5*h*aw*kk.z/kk.w;p.y+=position.y*h*mix(1.,.72,v.y);vec2 bl=-v.xz/max(length(v.xz),.05);p.xz+=bl*position.y*h*.8*v.y*v.y+vec2(sin(time*1.7+w.x*.35+w.y*.2),cos(time*1.3+w.y*.4))*.055*angin*position.y*position.y*h;
vU=kk.xy+vec2(ac.y>.5?position.x*.5+.5:.5-position.x*.5,1.-position.y)*kk.zw;float lw=lawan(v),kb=jernih(p),px=${S}.*kk.w*d/(h*fokus);
vT=kb*warnaPadi[id]*mix(vec3(1.),sawah?vec3(1.42,1.08,.62):vec3(1.34,1.10,.88),lem*(sawah?.75:.85))*tembusDaun(lw*.8,position.y)*caKali(caTeduh(b+vec3(0.,.3,0.),vec3(0.,1.,0.)),mix(1.,caBuka(b),.6))*(.84+.3*ac.y+.12*(f.g-.5))*vec3(1.+.16*(ac.z-.5),1.,1.)*terang*mix(id<2?.78:.62,1.08,position.y);vK=vec4(1.-kb,max(log2(px)-.7,0.),1.414*px,k);gl_Position=viewProjection*vec4(p,1.);}`;
  const padiFS = `${TEPI}uniform vec3 kabut;varying vec2 vU;varying vec3 vT;varying vec4 vK;void main(){vec4 t=textureLod(atlas,vU,vK.y);float a=tepi(t.a*1.12,vK.z);gl_FragColor=vec4(t.rgb*vT+kabut*vK.x,pudar(a,vK.w,vec3(.6)-t.rgb*1.2));}`;

  // ---------- pola pohon dekat ----------
  // Tiap pola = daftar kartu, dahan, dan daun di ruang pohon sendiri (skala 1, kaki di 0,0,0).
  function pola(nama, seed) {
    const J = JENIS[nama], R = rng(seed * 7919 + 13), P = { kartu: [], batang: [], daun: [] };
    const jauh = [0, 1].map(i => kotak(J.sel[i])).filter(Boolean), rata = J.rgb || [0, 1, 2].map(c => jauh.reduce((a, k) => a + k.rgb[c], 0) / Math.max(1, jauh.length));
    const warna = (sel, v) => { const k = kotak(sel).rgb; return [0, 1, 2].map(c => Math.min(1.7, Math.max(.5, rata[c] / k[c])) * v); };
    const kulit = (a, b, r1, r2, v = 1, sel = 'kulit') => P.batang.push({ a, b, r1, r2, w: [.8 * v, .78 * v, .74 * v], sel });
    if (J.tajuk) {
      const T = J.tajuk, B = T.bentuk, add = (x, y, z, nx, ny, nz, uk, ao) => { const l = Math.hypot(nx, ny, nz) || 1, sel = T.g[R() * T.g.length | 0]; P.kartu.push({ p: [x, y, z], n: [nx / l, ny / l, nz / l], s: uk, ao, w: warna(sel, .93 + R() * .16), sel, putar: B === 'lapis' ? (R() - .5) * .25 + .5 : B === 'bambu' ? .5 + (R() - .5) * .3 : .5 + (R() - .5) * .9, balik: R() < .5 }); };
      if (B === 'kubah' || B === 'payung' || B === 'kolom') {
        // beberapa gundukan di permukaan tajuk, supaya siluetnya bergelombang seperti pohon di video
        const nl = B === 'kubah' ? 10 : 11, G = [[0, T.y + T.t * .5, 0, T.r * .46, 1.04]];
        for (let i = 0; i < nl; i++) { const a = i * 2.4 + R() * .5, f = B === 'kolom' ? (i + .5) / nl : R(), rr = B === 'kolom' ? T.r * (.66 - .3 * Math.abs(f - .4)) : T.r * (i % 3 === 2 ? .32 + .1 * R() : .6 + .2 * R()), y = B === 'kolom' ? T.y + (f - .42) * T.t * 1.75 : B === 'payung' ? T.y + (R() - .25) * T.t * .5 : T.y + (i % 3 === 2 ? .3 + .35 * R() : -.72 + R() * .85) * T.t; G.push([Math.cos(a) * rr, y, Math.sin(a) * rr, T.r * (.24 + R() * .2), .84 + R() * .3]); }
        const per = Math.ceil(T.n / G.length);
        for (const [gx, gy, gz, gr, gt] of G) for (let i = 0; i < per; i++) {
          const v = 1 - 1.5 * (i + .5) / per, q = Math.sqrt(Math.max(0, 1 - v * v)), a = i * 2.399 + R() * .6, rr = gr * (.78 + R() * .3), x = gx + Math.cos(a) * q * rr, z = gz + Math.sin(a) * q * rr, y = gy + v * rr * (B === 'payung' ? .62 : .82);
          const ke = Math.hypot(x / T.r, z / T.r, (y - T.y) / T.t), dl = Math.min(1, ke), at = Math.min(1, Math.max(0, (y - T.y) / T.t * .5 + .5));
          if (y < 1.1) continue;
          add(x, y, z, Math.cos(a) * q * .6 + x / T.r, v * .6 + (y - T.y) / T.t + .1, Math.sin(a) * q * .6 + z / T.r, T.uk * (.8 + R() * .42), Math.min((.60 + .48 * at) * (.55 + .52 * dl ** 1.6) * (.86 + .26 * v) * gt, 1.16));
        }
      } else if (B === 'lapis') {               // sengon: lapisan tipis mendatar di ujung dahan
        for (let i = 0; i < T.n; i++) { const f = (i + .5) / T.n, lp = Math.floor(R() * 5), a = i * 2.399 + R(), rr = T.r * Math.sqrt(R()) * [.55, .85, 1, .8, .5][lp], y = T.y + (lp / 4 - .5) * T.t * 1.5 + (R() - .5) * .9 + (1 - (rr / T.r) ** 2) * 1.5 - .5; add(Math.cos(a) * rr, y, Math.sin(a) * rr, Math.cos(a) * .4, 1, Math.sin(a) * .4, T.uk * (.75 + R() * .5), .78 + .07 * lp + f * 0); }
      } else if (B === 'bambu') {               // bambu: batang melengkung keluar, daunnya menggantung di ujung
        for (let i = 0; i < 13; i++) {
          const a = i * 2.399 + R() * .5, ke = T.r * (.35 + .65 * Math.sqrt((i + .4) / 13)), hh = T.y + T.t * (.95 - .55 * (ke / T.r) ** 2) * (.85 + R() * .25);
          for (let j = 0; j < 5; j++) { const t = (i % 3 ? .3 : .14) + .165 * j + R() * .06, o = ke * t ** 2.1, y = hh * (t < .85 ? Math.sin(t * 1.5708 / .9) : 1 - (t - .85) * 1.1) * 1; add(Math.cos(a) * o + (R() - .5) * .7, y, Math.sin(a) * o + (R() - .5) * .7, Math.cos(a) * .8, .75, Math.sin(a) * .8, T.uk * (.72 + .3 * Math.sin(t * 3)), .55 + .5 * t); }
          if (i < 9) { const b = [Math.cos(a) * ke * .2, hh * .62, Math.sin(a) * ke * .2]; P.batang.push({ a: [Math.cos(a) * .5, -.3, Math.sin(a) * .5], b, r1: .055, r2: .04, w: [.75, .95, .5], sel: 'kulit' }); }
        }
      } else if (B === 'tunas') {               // pohon muda: dahan pendek berselang-seling dari dekat bawah sampai pucuk
        const nd = 10; for (let i = 0; i < nd; i++) { const f = .2 + .72 * i / (nd - 1), a = i * 2.4 + R() * .5, ke = T.r * (1.1 - f) * (.65 + R() * .5) * (f < .35 ? .8 : 1), y = T.y * 1.72 * f, u = [Math.cos(a) * ke, y + .35 * ke, Math.sin(a) * ke]; kulit([0, y - .1, 0], u, .028, .012, .85);
          for (let j = 0; j < 3; j++) { const t = .55 + .28 * j; add(u[0] * t + (R() - .5) * .3, y + .35 * ke * t + (R() - .4) * .3, u[2] * t + (R() - .5) * .3, Math.cos(a), .55, Math.sin(a), T.uk * (1.12 - .5 * f) * (.8 + R() * .4), .66 + .30 * f + .1 * j); } }
        for (let j = 0; j < 4; j++) add((R() - .5) * .35, T.y * 1.66 + (R() - .3) * .4, (R() - .5) * .35, R() - .5, 1, R() - .5, T.uk * .62, 1.04);
      } else for (let i = 0; i < T.n; i++) { const a = i * 2.399, f = (i + .5) / T.n, q = Math.sqrt(1 - f * f), rr = T.r * (.4 + .3 * R() + .22 * Math.sin(a * 2 + seed) + .1 * Math.sin(a * 5 + seed * 3)), x = Math.cos(a) * q * rr, z = Math.sin(a) * q * rr, y = .3 + f * T.y * 1.5 * (.8 + .4 * R()); add(x, y, z, x, .6 + f, z, T.uk * (.85 + R() * .5), .7 + .32 * f); }
      if (B === 'tunas') { kulit([0, -.3, 0], [.05, T.y, .04], J.batang[0], J.batang[0] * .6, .9); kulit([.05, T.y, .04], [0, T.y * 1.7, 0], J.batang[0] * .6, .015, .85); }
      else if (J.batang && B !== 'bambu') {
        const [r, h, nd] = J.batang, cb = [(R() - .5) * .5, h * .62, (R() - .5) * .5]; kulit([0, -.6, 0], cb, r * 1.25, r * .85, .9);
        for (let i = 0; i < nd + 1; i++) { const a = i / (nd + 1) * 6.283 + R(), rr = T.r * (.35 + .3 * R()), m = [cb[0] + Math.cos(a) * rr * .45, cb[1] + (T.y - cb[1]) * .55, cb[2] + Math.sin(a) * rr * .45], u = [Math.cos(a) * rr * 1.2, T.y + T.t * (B === 'lapis' ? .5 * R() : .1), Math.sin(a) * rr * 1.2]; kulit(cb, m, r * .62, r * .4, .85); kulit(m, u, r * .4, r * .12, .8); }
      }
    }
    if (J.pisang) {
      const nb = 4 + (R() * 2 | 0);
      for (let i = 0; i < nb; i++) {
        const a = i * 2.2 + R(), o = i ? .7 + R() * 1.25 : .1, x = Math.cos(a) * o, z = Math.sin(a) * o, h = (i ? (i % 3 === 2 ? .8 + R() * .8 : 2 + R() * 1.2) : 3.1 + R() * .5), mx = x + Math.cos(a) * .25 * h * .3, mz = z + Math.sin(a) * .25 * h * .3, b = h / 3;
        P.batang.push({ a: [x, -.2, z], b: [mx, h, mz], r1: .15 * Math.sqrt(b) + .03, r2: .085 * Math.sqrt(b) + .02, w: i % 2 ? [1.0, 1.02, .8] : [.95, .9, .8], sel: 'p_batang' });
        const nd = 6 + (R() * 3 | 0), a0 = R() * 6;
        for (let k = 0; k < nd; k++) {
          const f = k / (nd - 1), yaw = a0 + k * 2.4 + (R() - .5) * .5, L = (2.15 + R() * .75) * (.62 + .43 * Math.min(1, b)) * (f < .15 ? .8 : 1.1), e0 = 1.4 - f * .95 + (R() - .5) * .2, tua = f > .8 && R() < .42, v = .88 + R() * .26, robek = R() < .3 + .45 * f;
          P.daun.push({ o: [mx, h - .12 - f * .16, mz], L, yaw, e: tua ? e0 - .35 : e0, k: tua ? 2.1 + R() * .5 : .35 + f * 1.55 + R() * .5, B: (.33 + R() * .07) * (.6 + .42 * Math.min(1, b)), w: tua ? [1.5 * v, 1.0 * v, .74 * v] : f < .2 ? [1.06 * v, 1.0 * v, .66 * v] : f > .6 && R() < .3 ? [1.08 * v, .92 * v, .58 * v] : [.86 * v, .84 * v, .70 * v], lipat: .22 + f * .42 + R() * .1, sel: robek || tua ? 'p_sobek' : R() < .5 ? 'p_daun1' : 'p_daun2', balik: R() < .5 });
        }
        // daun mati menggantung menutupi batang: cokelat pucat
        if (h > 1.7) for (let k = 0; k < 2; k++) { const g = k * 2.6 + R(); P.kartu.push({ p: [mx + Math.cos(g) * .24, h * (.76 - .13 * k + R() * .06), mz + Math.sin(g) * .24], n: [Math.cos(g), .2, Math.sin(g)], s: .36 + R() * .12, ao: .8 + R() * .16, w: [1.34, 1.2, .94], sel: 'p_kering', putar: .5 + (R() - .5) * .16, balik: k > 0 }); }
      }
    }
    if (J.kelapa) {
      const h = 7.5 + R() * 1.6, lx = (R() - .5) * 1.8, lz = (R() - .5) * 1.8; let a = [0, -.4, 0]; for (let i = 1; i <= 4; i++) { const t = i / 4, b = [lx * t * t, h * t, lz * t * t]; kulit(a, b, .2 - .025 * (i - 1), .2 - .025 * i, 1.12); a = b; }
      for (let k = 0; k < 27; k++) { const f = k / 26, v = .9 + R() * .22; P.daun.push({ o: [lx, h, lz], L: 3.1 + R() * .7, yaw: k * 2.4 + R() * .3, e: 1.35 - f * 1.55, k: .75 + .55 * R() + f * .3, B: .5, w: f > .92 ? [1.6 * v, 1.15 * v, .7 * v] : [v, v, .9 * v], lipat: 1.38 + 2, sel: 'p_nyiur', balik: R() < .5 }); }
    }
    return P;
  }

  // Pola dipadatkan ke larik angka supaya menyusun pohon dekat tidak membuat objek baru.
  // kartu 14 angka: letak 3, arah 3, ukuran, teduh, warna 3, perbandingan, nomor+putaran, urutan jarang. Urutan depan ke belakang sudah dihitung untuk 9 arah lihat.
  const ARAH = [...Array(8)].map((_, i) => [Math.cos(i * .7854) * .94, .34, Math.sin(i * .7854) * .94]).concat([[0, 1, 0]]);
  function padat(P, NO) {
    const urut = (A, letak) => ARAH.map(d => Uint16Array.from([...A.keys()].sort((a, b) => { const p = letak(A[a]), q = letak(A[b]); return (q[0] - p[0]) * d[0] + (q[1] - p[1]) * d[1] + (q[2] - p[2]) * d[2]; }))), jr = i => ((i * 7 + 3) % 16) * 64, R = rng(P.kartu.length * 31 + P.daun.length), ac = A => A.map((_, i) => [R(), i]).sort((a, b) => a[0] - b[0]).reduce((o, [, i], k) => (o[i] = k, o), []);
    const rk = ac(P.kartu), rd = ac(P.daun), tb = Math.max(0, ...P.batang.map(b => b.b[1]));
    return { nk: P.kartu.length, nb: P.batang.length, nd: P.daun.length, tinggi: tb,
      kartu: Float32Array.from(P.kartu.flatMap((k, i) => [...k.p, ...k.n, k.s, k.ao, ...k.w, ATLAS[k.sel].h / ATLAS[k.sel].w * (k.balik ? -1 : 1), NO[k.sel] + jr(rk[i]) + Math.min(.98, Math.max(.02, k.putar)), (rk[i] * 7 + 3) % 16 / 16])),
      batang: Float32Array.from(P.batang.flatMap(k => [...k.a, k.r1, ...k.b, k.r2, ...k.w, NO[k.sel] + .1])),
      daun: Float32Array.from(P.daun.flatMap((k, i) => [...k.o, k.L, k.yaw, k.e, k.k, k.B, ...k.w, k.lipat > 2 ? 2 + (k.lipat - 2) / 1.5 : k.lipat / 1.5, NO[k.sel] + jr(rd[i]) + (k.balik ? .1 : .4), (rd[i] * 7 + 3) % 16 / 16])),
      uk: urut(P.kartu, k => k.p), ud: urut(P.daun, k => [k.o[0] + Math.cos(k.yaw) * k.L * .45, k.o[1] + (k.e - .5) * k.L * .3, k.o[2] + Math.sin(k.yaw) * k.L * .45]) };
  }

  // ---------- pabrik ----------
  function buat(scene, opsi = {}) {
    const B = window.BABYLON, atlas = opsi.atlas, K = ATLAS, engine = scene.getEngine(), gl = engine._gl;
    const o = Object.assign({ dekat: [20, 26], habis: [2600, 3000], bayang: 200, maksDekat: 40, kumpul: 250, lembut: true, mutu: 1 }, opsi);
    const st = B.ShaderStore ? B.ShaderStore.ShadersStore : B.Effect.ShadersStore, N = NAMA.length, KOTAK = Object.keys(K), NK = KOTAK.length, NO = {}, GER = KOTAK.filter(n => n.startsWith('h_')), BG = N * 3, BK = BG + GER.length; KOTAK.forEach((n, i) => NO[n] = i);
    const src = { inti: [jauhVS(1), intiFS], jauh: [jauhVS(0), jauhFS], kartu: [kartuVS(BK), kartuFS], daun: [daunVS(BK), daunFS], batang: [batangVS(BK), batangFS], bayang: [bayangVS, bayangFS], padi: [padiVS(), padiFS] };
    for (const k in src) { st['tanaman_' + k + 'VertexShader'] = src[k][0]; st['tanaman_' + k + 'FragmentShader'] = src[k][1]; }
    const U = ['bersih', 'viewProjection', 'eye', 'sunDir', 'kabut', 'haze', 'fogD', 'fogK', 'cahaya', 'terang', 'dekat', 'kumpul', 'fokus', 'time', 'angin', 'lembut', 'jauhBayang', 'tajam', 'jangkau', 'size', 'arah', 'adaPeta', 'tahap', 'datar', 'tinggi', 'geser', 'sela', 'rumpun', 'warnaPadi'];
    const halus = gl && gl.getParameter(gl.SAMPLES) > 1, msaa = () => o.lembut && halus && o.mutu >= .3 ? 1 : 0, mats = {}, daftarMat = [];
    // tabel bentuk: tiap baris satu pandangan. 0 letak di atlas, 1 lebar, tinggi, tinggi pusat, kaki; 2 warna, ada inti; 3 pusat inti; 4.. sudut luar + sudut inti
    const bar = BK + NK, tab = new Float32Array(LB * bar * 4), kisi = (b, k, v) => tab.set(v, (b * LB + k) * 4), baris = (b, nm, w, h, y0, warna, kaki = 0) => { const k = K[nm], L = k.luar || [...Array(KS)].flatMap((_, i) => { const a = i / KS * 6.2832, c = Math.cos(a), s = Math.sin(a), q = Math.min(1 / Math.max(Math.abs(c), Math.abs(s)), 1.3); return [.5 + c * q * .5, .5 + s * q * .5]; }), I = k.inti, pu = k.pusat || [.5, .5], ada = I && I.some((v, i) => Math.abs(v - pu[i & 1]) > .02) ? 1 : 0; kisi(b, 0, uv(nm)); kisi(b, 1, [w, h, y0, kaki]); kisi(b, 2, [...warna, ada]); kisi(b, 3, [...pu, 0, 0]); for (let i = 0; i < KS; i++) kisi(b, 4 + i, [L[i * 2], L[i * 2 + 1], ...(ada ? [I[i * 2], I[i * 2 + 1]] : pu)]); };
    NAMA.forEach((n, id) => { const J = JENIS[n], T = J.sel.map((s, i) => { const nm = K[s] ? s : (K[J.sel[1]] ? J.sel[1] : K[J.sel[0]] ? J.sel[0] : 'a_terang'); return [nm, J.l[i], J.l[i] * K[nm].h / K[nm].w]; }), hs = T[0][2], y0 = [hs * .5 - .12, J.polos ? hs * .5 - .1 : J.utuh ? hs * .5 : Math.max(hs * .5, T[1][2] * .42), J.polos ? hs * .5 : J.utuh ? hs * .74 : hs * .62]; J.H = hs;
      const k0 = K[T[0][0]].rgb, k1 = K[T[1][0]].rgb; J.rata = k0.map((v, c) => (v + k1[c]) / 2 * (J.w ? J.w[c] : 1));
      T.forEach(([nm, w, h], i) => baris(id * 3 + i, nm, w, h, y0[i], (i === 2 && !J.polos ? k1.map((e, c) => Math.min(1.6, Math.max(.6, e / K[nm].rgb[c]))) : [1, 1, 1]).map((e, c) => e * (J.w && i < 2 ? J.w[c] : 1)), i === 0 && !J.utuh ? K[nm].kaki || 0 : 0)); });
    GER.forEach((n, i) => baris(BG + i, n, 32, 18, 8.2, [1, 1, 1])); KOTAK.forEach((n, i) => baris(BK + i, n, 1, 1, 0, [1, 1, 1]));
    const tabel = new B.RawTexture(tab, LB, bar, 5, scene, false, false, 1, 1); tabel.wrapU = tabel.wrapV = 0;
    const vDekat = new B.Vector2(...o.dekat), rumpun = PADI.flatMap(n => { const k = K[n], r = RUMPUN[n]; return [0, 1, 2, 3, 4].flatMap(i => { const [a, b] = r[i % r.length]; return [(k.x + a * k.w) / S, k.y / S, (b - a) * k.w / S, k.h / S]; }); });
    for (const k in src) {
      const m = mats[k] = new B.ShaderMaterial('tanaman-' + k, scene, 'tanaman_' + k, { attributes: ['position'], uniforms: U, samplers: ['atlas', 'tabel', 'hT', 'petakT'], needAlphaBlending: k === 'bayang' }); daftarMat.push(m);
      m.backFaceCulling = false; if (k !== 'bayang') m.setTexture('atlas', atlas); else { m.alphaMode = 2; m.disableDepthWrite = true; } if (k !== 'bayang' && k !== 'padi') m.setTexture('tabel', tabel);
      m.setFloat('jauhBayang', o.bayang); m.setVector2('dekat', vDekat); m.setFloat('kumpul', o.kumpul);
    }
    mats.padi.setArray4('rumpun', rumpun); mats.padi.setVector3('bersih', new B.Vector3(0, 0, 0)); mats.padi.setFloats('tinggi', TINGGI_PADI); mats.padi.setArray3('warnaPadi', WARNA_PADI.flat());
    const atur = p => { for (const m of daftarMat) for (const n in p) { const v = p[n]; if (v == null || n === 'dekat' || n === 'kumpul' || n === 'habis') continue; if (typeof v === 'number') m.setFloat(n, v); else if (v.length === 2) m.setVector2(n, new B.Vector2(...v)); else m.setVector3(n, Array.isArray(v) ? new B.Vector3(...v) : v); } if (p.sunDir) o.sunDir = Array.isArray(p.sunDir) ? p.sunDir : [p.sunDir.x, p.sunDir.y, p.sunDir.z]; for (const n of ['dekat', 'kumpul', 'habis']) if (p[n] != null) o[n] = p[n]; mutu(o.mutu); };
    let lx = 1e9, ly = 0, lz = 0, lf = 9, lp = 9, nx = 1e9, nz = 1e9, ny = 0;

    const lembar = (nm, pos, idx, m) => { const q = new B.Mesh('tanaman-' + nm, scene), d = new B.VertexData(); d.positions = pos; d.indices = idx; d.applyToMesh(q); q.material = m; q.alwaysSelectAsActiveMesh = true; q.isPickable = false; q.doNotSyncBoundingInfo = true; q.setEnabled(false); return q; }, M = {};
    // yang padat dan yang dekat digambar sebelum tanah: tanah di baliknya tidak perlu dihitung. Tepi pohon jauh dan padi tetap sesudah tanah.
    const dulukan = () => { if (o.dulu === false) return; const s = scene.meshes, a = [M.batang, M.daun, M.kartu, M.inti]; for (let i = s.length - 1; i >= 0; i--) if (a.includes(s[i])) s.splice(i, 1); s.unshift(...a); };
    { const p = [], a = [], b = []; for (const l of [0, 1]) for (let i = 0; i < KS; i++) p.push(i, l, 0); p.push(0, 2, 0); for (let i = 0; i < KS; i++) { const j = (i + 1) % KS; a.push(i, j, KS + j, i, KS + j, KS + i); b.push(KS * 2, KS + i, KS + j); }
      M.inti = lembar('inti', p, b, mats.inti); M.jauh = lembar('jauh', p, a, mats.jauh); const f = []; for (let i = 1; i < KS - 1; i++) f.push(0, i, i + 1); M.kartu = lembar('kartu', p.slice(0, KS * 3), f, mats.kartu); }
    { const p = [], i = [], n = 8; for (let j = 0; j < n; j++) p.push(Math.cos(j * 6.2832 / n) * 1.04, Math.sin(j * 6.2832 / n) * 1.04, j * 6.2832 / n); for (let j = 1; j < n - 1; j++) i.push(0, j, j + 1); M.bayang = lembar('bayang', p, i, mats.bayang); }
    { const p = [], i = [], n = 9; for (let j = 0; j <= n; j++) for (const x of [-1, 0, 1]) p.push(x, j / n, 0); for (let j = 0; j < n; j++) for (const e of [0, 1]) { const a = j * 3 + e; i.push(a, a + 1, a + 4, a, a + 4, a + 3); } M.daun = lembar('daun', p, i, mats.daun); }
    { const p = [], i = [], n = 7; for (const y of [0, 1]) for (let j = 0; j <= n; j++) p.push(j / n, y, 0); for (let j = 0; j < n; j++) i.push(j, j + 1, j + n + 2, j, j + n + 2, j + n + 1); M.batang = lembar('batang', p, i, mats.batang); }
    // tepi halus: alpha-to-coverage hanya selama lembar ini digambar, dan kanal alpha kanvas tidak disentuh
    for (const k of ['jauh', 'kartu', 'daun']) tepiHalus(M[k]);
    function tepiHalus(m) { m.onBeforeRenderObservable.add(() => { if (!msaa()) return; gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE); gl.colorMask(true, true, true, false); }); m.onAfterRenderObservable.add(() => { gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE); gl.colorMask(true, true, true, true); }); }
    const pulih = scene.onBeforeRenderObservable.add(() => { gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE); gl.colorMask(true, true, true, true); });
    let defLama = null, cahayaNyala = false; // bulatan bayangan lama mati sendiri begitu bahan pohon diikat ke Cahaya
    const wadah = {}, mati = {}, siap = (k, n) => { const w = wadah[k] = { a: new Float32Array(Math.max(1, n) * BIL), n: 0, max: Math.max(1, n) }; M[k].thinInstanceSetBuffer('matrix', w.a, 16, false); return w; };
    // inti memakai penyangga GPU yang sama dengan jauh: sekali kirim untuk dua lembar
    const kembar = () => { M.inti.thinInstanceSetBuffer('matrix', new Float32Array(16), 16, true); const b = M.jauh._thinInstanceDataStorage.matrixBuffer; for (let i = 0; i < 4; i++) M.inti.setVerticesBuffer(b.createVertexBuffer('world' + i, i * 4, 4)); M.inti._thinInstanceDataStorage.matrixData = wadah.jauh.a; };
    let panas = 0, rTuju = 1e9, rKini = 1e9, faktorBatas = 1, rKumpul = o.kumpul, rBayang = o.bayang, maks = o.maksDekat;
    // selama bingkai pertama semua lembar digambar minimal sekali supaya shadernya selesai dikompilasi sebelum dibutuhkan
    const nyala = (k, w) => { M[k].setEnabled(w.n > 0 && !mati[k] && !(cahayaNyala && k === 'bayang')); if (w.n) M[k].thinInstanceCount = w.n; };
    const kirim = k => { const w = wadah[k]; if (!w) return; if (!w.n && panas < 90) { w.a.fill(0, 0, 16); w.a[1] = w.a[13] = -9999; w.a[15] = k === 'jauh' ? 0 : 1; w.n = 1; } if (w.n) { engine.bindArrayBuffer(M[k]._thinInstanceDataStorage.matrixBuffer.getBuffer()); gl.bufferSubData(gl.ARRAY_BUFFER, 0, w.a, 0, w.n * BIL); } nyala(k, w); if (k === 'jauh') nyala('inti', w); };
    siap('kartu', o.maksDekat * 118); siap('daun', o.maksDekat * 60); siap('batang', o.maksDekat * 24);

    // semua angka per pohon: dasar 16 (langsung ke GPU), bayangan 16, lalu bantu untuk menyusun yang dekat
    let nT = 0, nA = 0, dasar = null, gelap = null, urut = null, ember = null, putar = null, pusatPola = [], nomorPola = null, perluMutu = false, tinggiFn = null; const hit = new Uint32Array(1026), polaKas = {};
    const ambilPola = (j, s) => polaKas[j + s] || (polaKas[j + s] = Object.assign(padat(pola(j, s + 1), NO), { tutup: JENIS[j].tajuk && /kubah|payung|kolom/.test(JENIS[j].tajuk.bentuk) }));
    // daftar: { jenis, x, y, z, s (skala), lb (pelebaran), putar, acak (0..1), warna:[r,g,b]? }.  luar > 0: pohon dicerminkan keluar tepi peta (-480..480) sejauh itu, sama seperti tanah.js
    function pohon(daftar, tinggi, luar = 0) {
      tinggiFn = tinggi || null; const asli = daftar.length; if (luar > 0) { const T = 480, c = []; for (const t of daftar) { const X = [t.x], Z = [t.z]; if (Math.abs(t.x) > T - luar) X.push(Math.sign(t.x) * 2 * T - t.x); if (Math.abs(t.z) > T - luar) Z.push(Math.sign(t.z) * 2 * T - t.z); for (const x of X) for (const z of Z) if (x !== t.x || z !== t.z) c.push({ ...t, x, z, y: t.y }); } daftar = daftar.concat(c); }
      const n = daftar.length, H = []; for (const t of daftar) if (t.y == null) t.y = tinggi ? tinggi(t.x, t.z) : 0;
      // rapat: tajuknya bersentuhan dengan dua tetangga atau lebih, digambar tanpa batang, turun sampai tanah, dan kakinya gelap
      const sel = new Map(), kunci = (a, b) => a * 8192 + b, UJ = 14; daftar.forEach((t, i) => { const k = kunci(Math.floor(t.x / UJ), Math.floor(t.z / UJ)), a = sel.get(k); if (a) a.push(i); else sel.set(k, [i]); });
      const lebarM = t => JENIS[t.jenis].l[1] * (t.s || 1) * (t.lb || 1), besar = t => JENIS[t.jenis].tajuk && t.jenis !== 'semak' && t.jenis !== 'semakkering' && t.jenis !== 'muda', rapat = daftar.map((t, i) => { if (!besar(t) || JENIS[t.jenis].utuh) return 0; const a = Math.floor(t.x / UJ), b = Math.floor(t.z / UJ), w = lebarM(t); let c = 0; for (let p = a - 1; p <= a + 1; p++) for (let q = b - 1; q <= b + 1; q++) for (const j of sel.get(kunci(p, q)) || []) if (j !== i && besar(daftar[j]) && Math.hypot(daftar[j].x - t.x, daftar[j].z - t.z) < (w + lebarM(daftar[j])) * .52) c++; return c > 1 ? 1 : 0; });
      // gerombol: kotak 22 m berisi 3 tanaman atau lebih. Kelompok yang isinya kebanyakan semak dan pisang tetap digambar satu per satu
      const G = new Map(), UG = 22; daftar.forEach((t, i) => { const k = kunci(Math.floor(t.x / UG), Math.floor(t.z / UG)), a = G.get(k); if (a) a.push(i); else G.set(k, [i]); });
      const kecil = i => !besar(daftar[i]), ger = []; for (const a of G.values()) { if (a.length < 3 || a.filter(kecil).length > a.length * .55) continue; const g = { a, x: 0, y: 0, z: 0 }; for (const i of a) { g.x += daftar[i].x / a.length; g.y += daftar[i].y / a.length; g.z += daftar[i].z / a.length; } ger.push(g); }
      nT = n; nA = n + ger.length; dasar = new Float32Array(nA * BIL); gelap = new Float32Array(n * BIL); urut = new Uint32Array(nA); ember = new Uint16Array(nA); putar = new Float32Array(n); nomorPola = new Uint16Array(n); pusatPola = []; const noPola = {}, W = [];
      const sd = o.sunDir, gx = -sd[0] / sd[1], gz = -sd[2] / sd[1], T = tinggi || (() => null);
      daftar.forEach((t, i) => {
        const R = rng((t.acak * 1e6 | 0) + (i < asli ? i : 7) * 31), J = JENIS[t.jenis], s = t.s || 1, v = .82 + R() * .34, h = (R() - .5) * .2, w = t.warna || [v * (1 + h), v * (1 + h * .15), v * (1 - h * .4)], lb = t.lb || (rapat[i] ? .92 + R() * .4 : /^semak/.test(t.jenis) ? .85 + R() * .5 : .92 + R() * .2), r = J.l[1] * .56 * s * lb, hh = Math.min(5, J.l[0] * .4) * s, x = t.x + gx * hh * .45, z = t.z + gz * hh * .45, y = (a, b) => { const e = T(x + a * r, z + b * r); return e == null ? t.y : e; }; W.push(w);
        dasar.set([t.x, t.y - .05, t.z, s, w[0], w[1], w[2], IDX[t.jenis] * 3, t.acak, (R() < .5 ? 1 : 0) + (J.polos ? 2 : 0) + (rapat[i] ? 4 : 0) + (J.pisang || J.kelapa ? 8 : 0), lb, Math.min(o.habis[1], J.l[0] * s * (J.l[0] < 6.5 && !J.kelapa ? 58 : 155)), t.x, t.y, t.z, 0], i * BIL);
        gelap.set([x, t.y, z, r, y(-1, -1), y(-1, 1), y(1, -1), y(1, 1), J.polos || J.pisang || J.kelapa ? .36 : rapat[i] ? .56 : .5, R(), R(), 0, 0, 0, 0, 1], i * BIL);
        putar[i] = t.putar || t.acak * 6.28; const np = J.polos ? 0 : (t.acak * 997 | 0) % 6, kp = t.jenis + np; if (noPola[kp] == null) { noPola[kp] = pusatPola.length; pusatPola.push(J.polos ? null : ambilPola(t.jenis, np)); } nomorPola[i] = noPola[kp];
      });
      ger.forEach((g, e) => {
        const a = g.a, R = rng(Math.round(g.x * 13 + g.z * 7919)), n = a.length; let ht = 0, nb = 0, x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9, c = [0, 0, 0], sum = 0, campur = 0;
        for (const i of a) { const t = daftar[i], J = JENIS[t.jenis], l = lebarM(t), q = l * l; x0 = Math.min(x0, t.x - l * .4); x1 = Math.max(x1, t.x + l * .4); z0 = Math.min(z0, t.z - l * .4); z1 = Math.max(z1, t.z + l * .4); for (let k = 0; k < 3; k++) c[k] += J.rata[k] * W[i][k] * q; sum += q; if (besar(t)) { ht += J.H * (t.s || 1); nb++; } if (J.utuh || t.jenis === 'tinggi' || t.jenis === 'bambu') campur++; }
        const v = campur && R() < .75 ? 3 + (R() * 2 | 0) : R() * 5 | 0, sel = K[GER[Math.min(v, GER.length - 1)]], s = Math.min(1.35, Math.max(.5, ht / Math.max(1, nb) / 10.5)) * (.92 + R() * .2), lebar = Math.min(34, Math.max(17, Math.max(x1 - x0, z1 - z0) * 1.12 + 2)), q = c.map((v, k) => Math.min(2.6, Math.max(.4, v / sum / sel.rgb[k] * .84)));
        dasar.set([g.x, g.y - .8, g.z, s, ...q, BG + Math.min(v, GER.length - 1), R(), R() < .5 ? 1 : 0, lebar / 32 / s, o.habis[1], g.x, g.y, g.z, 2], (nT + e) * BIL); for (const i of a) { const p = i * BIL; dasar[p + 12] = g.x; dasar[p + 13] = g.y; dasar[p + 14] = g.z; dasar[p + 15] = 1; }
      });
      // untuk fisika drone: 6 angka per tanaman, tanpa pohon cermin di luar peta: x, y tanah, z, tinggi, jari-jari tajuk, jari-jari batang (0 = tidak ada batang yang bisa ditabrak: semak, ilalang)
      const HL = api.halangan = new Float32Array(asli * 6); for (let i = 0; i < asli; i++) { const t = daftar[i], J = JENIS[t.jenis], s = t.s || 1; HL.set([t.x, t.y, t.z, J.H * s, J.l[1] * .44 * s * dasar[i * BIL + 10], (J.batang ? J.tajuk.bentuk === 'bambu' ? .5 : J.batang[0] : J.pisang ? .16 : J.kelapa ? .18 : /^(kering|ranggas)$/.test(t.jenis) ? .16 : 0) * s], i * 6); } api.jumlahHalangan = asli;
      siap('jauh', nA); kembar(); siap('bayang', n); api.jumlahPohon = n; api.jumlahGerombol = ger.length; lx = nx = 1e9; dulukan(); return { pohon: n, gerombol: ger.length, rapat: rapat.reduce((a, b) => a + b, 0) };
    }
    // pilihan terdekat disimpan urut di larik tetap, tanpa alokasi
    const pilD = new Float32Array(o.maksDekat + 1), pilI = new Int32Array(o.maksDekat + 1);
    function susunDekat(c) {
      const dk = o.dekat[1] * api._d + 2.5, W = wadah, Kr = W.kartu, Bt = W.batang, Dn = W.daun; Kr.n = Dn.n = Bt.n = 0; let np = 0, luber = 0;
      for (let i = 0; i < nT; i++) { const q = i * BIL, dx = dasar[q] - c.x; if (dx > dk || dx < -dk) continue; const dz = dasar[q + 2] - c.z; if (dz > dk || dz < -dk || !pusatPola[nomorPola[i]]) continue; const dy = dasar[q + 1] + 3 * dasar[q + 3] - c.y, d = Math.sqrt(dx * dx + dy * dy + dz * dz); if (d >= dk) continue; if (np === maks + 1 && d >= pilD[maks]) { luber = 1; continue; } let j = np <= maks ? np++ : maks; if (j === maks) luber = 1; while (j > 0 && pilD[j - 1] > d) { pilD[j] = pilD[j - 1]; pilI[j] = pilI[j - 1]; j--; } pilD[j] = d; pilI[j] = i; }
      // terlalu banyak pohon dekat: jarak peralihan dipendekkan, sisanya tetap memakai foto jauh
      rTuju = np > maks ? Math.max(6, pilD[maks] - 2.5) : o.dekat[1] * api._d; if (rTuju < rKini) rKini = rTuju; np = Math.min(np, maks); api.jumlahDekat = np;
      for (let e = 0; e < np; e++) {
        const i = pilI[e], b = i * BIL, P = pusatPola[nomorPola[i]], s = dasar[b + 3], lb = s * dasar[b + 10], py = putar[i], ca = Math.cos(py), sa = Math.sin(py), tx = dasar[b], ty = dasar[b + 1], tz = dasar[b + 2], w0 = dasar[b + 4], w1 = dasar[b + 5], w2 = dasar[b + 6], by = ty + 3 * s;
        const vx = c.x - tx, vy = c.y - ty - 6 * s, vz = c.z - tz, vl = Math.sqrt(vx * vx + vy * vy + vz * vz) || 1, ux = (vx * ca + vz * sa) / vl, uy = vy / vl, uz = (vz * ca - vx * sa) / vl, tutup = P.tutup && vl > 9 * s, dq = Math.max(0, pilD[e] - 2.5), jr = Math.min(1, Math.max(0, (dq - 8) / 16)), jj = jr * jr * (3 - 2 * jr), qk = 1 - .34 * jj + .12, qd = 1 - .5 * jj + .12;
        let ar = 0, m = -9; for (let k = 0; k < 9; k++) { const t = ARAH[k], d = t[0] * ux + t[1] * uy + t[2] * uz; if (d > m) { m = d; ar = k; } }
        { const F = P.batang, a = Bt.a; for (let k = 0; k < P.nb && Bt.n < Bt.max; k++) { const f = k * 12, q = Bt.n++ * BIL; a[q] = tx + (F[f] * ca - F[f + 2] * sa) * lb; a[q + 1] = ty + F[f + 1] * s; a[q + 2] = tz + (F[f] * sa + F[f + 2] * ca) * lb; a[q + 3] = F[f + 3] * s; a[q + 4] = tx + (F[f + 4] * ca - F[f + 6] * sa) * lb; a[q + 5] = ty + F[f + 5] * s; a[q + 6] = tz + (F[f + 4] * sa + F[f + 6] * ca) * lb; a[q + 7] = F[f + 7] * s; a[q + 8] = F[f + 8]; a[q + 9] = F[f + 9]; a[q + 10] = F[f + 10]; a[q + 11] = .8; a[q + 12] = tx; a[q + 13] = by; a[q + 14] = tz; a[q + 15] = F[f + 11]; } }
        { const F = P.kartu, U = P.uk[ar], a = Kr.a; for (let k = 0; k < P.nk && Kr.n < Kr.max; k++) { const f = U[k] * 14; if (F[f + 13] > qk || (tutup && F[f + 3] * ux + F[f + 4] * uy + F[f + 5] * uz < -.12)) continue; const q = Kr.n++ * BIL; a[q] = tx + (F[f] * ca - F[f + 2] * sa) * lb; a[q + 1] = ty + F[f + 1] * s; a[q + 2] = tz + (F[f] * sa + F[f + 2] * ca) * lb; a[q + 3] = F[f + 6] * s; a[q + 4] = F[f + 3] * ca - F[f + 5] * sa; a[q + 5] = F[f + 4]; a[q + 6] = F[f + 3] * sa + F[f + 5] * ca; a[q + 7] = F[f + 7]; a[q + 8] = F[f + 8] * w0; a[q + 9] = F[f + 9] * w1; a[q + 10] = F[f + 10] * w2; a[q + 11] = F[f + 11]; a[q + 12] = tx; a[q + 13] = by; a[q + 14] = tz; a[q + 15] = F[f + 12]; } }
        { const F = P.daun, U = P.ud[ar], a = Dn.a; for (let k = 0; k < P.nd && Dn.n < Dn.max; k++) { const f = U[k] * 14; if (F[f + 13] > qd) continue; const q = Dn.n++ * BIL; a[q] = tx + (F[f] * ca - F[f + 2] * sa) * s; a[q + 1] = ty + F[f + 1] * s; a[q + 2] = tz + (F[f] * sa + F[f + 2] * ca) * s; a[q + 3] = F[f + 3] * s; a[q + 4] = F[f + 4] + py; a[q + 5] = F[f + 5]; a[q + 6] = F[f + 6]; a[q + 7] = F[f + 7] * s; a[q + 8] = F[f + 8] * w0; a[q + 9] = F[f + 9] * w1; a[q + 10] = F[f + 10] * w2; a[q + 11] = F[f + 11]; a[q + 12] = tx; a[q + 13] = by; a[q + 14] = tz; a[q + 15] = F[f + 12]; } }
      }
      kirim('kartu'); kirim('batang'); kirim('daun');
    }
    // panggil tiap frame. Urutan depan-ke-belakang dan daftar dekat hanya dihitung ulang kalau kamera cukup bergeser. Tidak membuat objek atau larik baru.
    function perbarui(cam, waktu, paksa) {
      const V = cam.getViewMatrix().m, c = cam.globalPosition || cam.position, tg = Math.tan(cam.fov / 2), tl = engine.getRenderHeight(), fk = tl / 2 / tg, lm = msaa();
      for (let i = 0; i < daftarMat.length; i++) { const m = daftarMat[i]; m.setVector3('eye', c); if (waktu != null) m.setFloat('time', waktu); m.setFloat('lembut', lm); m.setFloat('fokus', fk); }
      if (M.padi && Tpadi) { const jd = jPadi * api._p, ada = !mati.padi && nPadi > 0 && (!tinggiFn || c.y - tinggiFn(c.x, c.z) < jd + 3); if (M.padi.isEnabled(false) !== ada) M.padi.setEnabled(ada); }
      if (mats.jauh.options.defines !== defLama) { defLama = mats.jauh.options.defines; cahayaNyala = defLama.includes('#define CAHAYA'); lx = 1e9; }
      if (!dasar) return; if (panas < 91 && ++panas < 91) paksa = true; if (perluMutu) { paksa = true; perluMutu = false; }
      if (paksa || (c.x - nx) ** 2 + (c.z - nz) ** 2 + (c.y - ny) ** 2 > 4) { nx = c.x; ny = c.y; nz = c.z; susunDekat(c); }
      const rd = o.dekat[1] * api._d; if (rKini > rd) rKini = rd; rKini += (Math.min(rTuju, rd) - rKini) * .08; vDekat.x = rKini * o.dekat[0] / o.dekat[1]; vDekat.y = rKini;
      const t = scene.useRightHandedSystem ? -1 : 1, fx = V[2] * t, fy = V[6] * t, fz = V[10] * t, arah = Math.atan2(fx, fz), pitch = Math.asin(Math.max(-1, Math.min(1, fy))); let da = arah - lf; da = Math.abs(Math.atan2(Math.sin(da), Math.cos(da)));
      if (!paksa && da < .05 && Math.abs(pitch - lp) < .06 && (c.x - lx) ** 2 + (c.y - ly) ** 2 + (c.z - lz) ** 2 < 4) return;
      lx = c.x; ly = c.y; lz = c.z; lf = arah; lp = pitch; const w = wadah.jauh, a = w.a, wb = wadah.bayang, ab = wb.a, rs = engine.getRenderWidth() / tl, sd = Math.min(3.1, Math.atan(tg * Math.hypot(rs, 1)) + .07), cs = Math.cos(sd), r1 = Math.max(0, rKumpul - 2.5), r2 = rKumpul * 1.16 + 2.5, habis = o.habis[1]; hit.fill(0); wb.n = 0;
      for (let i = 0; i < nA; i++) {
        const q = i * BIL, x = dasar[q], y = dasar[q + 1] + 4, z = dasar[q + 2], dx = x - c.x, dy = y - c.y, dz = z - c.z, l = Math.sqrt(dx * dx + dy * dy + dz * dz), cr = dasar[q + 15]; ember[i] = 65535; if (l > habis || l > dasar[q + 11] * faktorBatas + 4 || (l > 25 && dx * fx + dy * fy + dz * fz < cs * l - (cr > 1 ? 22 : 12))) continue;
        if (!cahayaNyala && l < rBayang && i < nT) { const e = wb.n++ * BIL; for (let k = 0; k < 11; k++) ab[e + k] = gelap[q + k]; ab[e + 15] = 1; }
        if (cr > 0) { const gx = dasar[q + 12] - c.x, gy = dasar[q + 13] - c.y, gz = dasar[q + 14] - c.z, g = Math.sqrt(gx * gx + gy * gy + gz * gz); if (cr > 1 ? g < r1 : g > r2) continue; }
        const b = l < 300 ? l * 2 | 0 : Math.min(1023, 600 + (l - 300) * .16 | 0); ember[i] = b; hit[b + 1]++;
      }
      for (let k = 1; k < 1025; k++) hit[k] += hit[k - 1]; const jm = hit[1024]; for (let i = 0; i < nA; i++) if (ember[i] < 65535) urut[hit[ember[i]]++] = i;
      for (let e = 0; e < jm; e++) { const q = urut[e] * BIL, r = e * BIL; for (let k = 0; k < 16; k++) a[r + k] = dasar[q + k]; a[r + 11] *= faktorBatas; } w.n = jm; kirim('jauh'); kirim('bayang');
    }
    // mutu 0..1: jarak dan jumlah diubah saat jalan, tidak ada yang dibangun ulang. 1 = penuh. Di bawah .3 tepi daun tidak lagi dihaluskan.
    function mutu(q) {
      if (q != null) { o.mutu = Math.max(0, Math.min(1, q)); const m = o.mutu; api._d = .55 + .45 * m; api._p = .45 + .55 * m; maks = Math.max(6, Math.min(o.maksDekat, Math.round(o.maksDekat * (.25 + .75 * m)))); rKumpul = o.kumpul * (.45 + .55 * m); rBayang = o.bayang * (.3 + .7 * m); faktorBatas = .45 + .55 * m;
        for (const e of daftarMat) { e.setFloat('kumpul', rKumpul); e.setFloat('jauhBayang', rBayang); } setelPadi(); perluMutu = true; } return o.mutu;
    }
    // padi: { tinggi: tekstur (R = tinggi meter), petak: tekstur, size: lebar dunia yang ditutup tekstur, jangkau, arah atau arahBaris, baris } atau { tahap: 0..1, datar: y }.  arahBaris dan baris = T.arahBaris dan T.jarakBaris dari tanah.js
    let Tpadi = null, jPadi = 14, nPadi = 0; const setelPadi = () => { if (!M.padi || !Tpadi) return; const J = jPadi * api._p; let n = 0; while (n < Tpadi.length && Tpadi[n] < J + .6) n++; nPadi = n; M.padi.thinInstanceCount = Math.max(1, n); mats.padi.setFloat('jangkau', J); };
    function padi(p = {}) {
      if (M.padi) { M.padi.dispose(); M.padi = null; } if (p === false) return; const J = jPadi = p.jangkau || 14, dx = p.sela || 1, dz = p.baris || .27, nx = Math.ceil(2 * J / dx) + 2, nz = Math.ceil(2 * J / dz) + 2, T = [];
      for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const x = (i - (nx >> 1)) * dx, z = (j - (nz >> 1)) * dz, d = Math.hypot(x, z); if (d < J + .6) T.push([d, x, z]); } T.sort((a, b) => a[0] - b[0]);
      const a = new Float32Array(T.length * 16); T.forEach((t, i) => { a[i * 16] = t[1]; a[i * 16 + 1] = t[2]; a[i * 16 + 15] = 1; }); Tpadi = Float32Array.from(T, t => t[0]);
      const P = [], I = []; for (let t = 0; t < 5; t++) { const b = t * 6; P.push(-.36, 0, t, .36, 0, t, .88, .42, t, .6, 1, t, -.6, 1, t, -.88, .42, t); for (let i = 1; i < 5; i++) I.push(b, b + i, b + i + 1); }
      M.padi = lembar('padi', P, I, mats.padi); tepiHalus(M.padi); M.padi.thinInstanceSetBuffer('matrix', a, 16, true); M.padi.setEnabled(!mati.padi);
      const m = mats.padi, ada = !!(p.tinggi && p.petak), kosong = ada ? null : B.RawTexture.CreateRGBATexture(new Uint8Array([0, 0, 0, 0]), 1, 1, scene, false); m.setTexture('hT', ada ? p.tinggi : kosong); m.setTexture('petakT', ada ? p.petak : kosong);
      m.setFloat('adaPeta', ada ? 1 : 0); m.setFloat('size', p.size || 1); m.setFloat('arah', p.arahBaris != null ? p.arahBaris + Math.PI / 2 : p.arah || 0); m.setFloat('tahap', p.tahap == null ? .1 : p.tahap); m.setFloat('datar', p.datar || 0); m.setVector2('geser', new B.Vector2(...(p.geser || [0, 0]))); m.setVector2('sela', new B.Vector2(dx, dz)); api.jumlahPadi = T.length * 5; setelPadi();
    }
    // Pohon dari paket peta: paket = isi peta.json, tinggi(x,z), tertutup(x,z) benar kalau titik itu tidak boleh ditumbuhi (bangunan, tol, jalan).
    // opsi: { kelas: fungsi (x,z) -> 0..8 (T.kelas dari tanah.js; tanpa ini tepi rel saja yang ditambah), tambah: 0..1 kerapatan tambahan, luar: meter pohon cermin di luar peta }
    function dariPaket(paket, tinggi, tertutup, opsi = {}) {
      const kelas = opsi.kelas || (typeof paket.kelas === 'function' ? paket.kelas : null), tb = opsi.tambah == null ? 1 : opsi.tambah, tutup = tertutup || (() => false), D = [], U = 5, nu = 192, isi = new Uint8Array(nu * nu), diU = (x, z) => { const a = Math.floor(x / U + nu / 2), b = Math.floor(z / U + nu / 2); return a < 0 || b < 0 || a >= nu || b >= nu ? -1 : b * nu + a; }, hs = (x, z, k) => { const s = Math.sin(x * 12.9898 + z * 78.233 + k * 37.719) * 43758.5453; return s - Math.floor(s); }, halus = (x, z, k) => { const i = Math.floor(x), j = Math.floor(z); let u = x - i, v = z - j; u *= u * (3 - 2 * u); v *= v * (3 - 2 * v); return (hs(i, j, k) * (1 - u) + hs(i + 1, j, k) * u) * (1 - v) + (hs(i, j + 1, k) * (1 - u) + hs(i + 1, j + 1, k) * u) * v; };
      if (paket.matahari && !opsi.sunDir) atur({ sunDir: paket.matahari }); else if (opsi.sunDir) atur({ sunDir: opsi.sunDir }); // sebelum pohon disusun, karena bulatan bayangan memakai arah ini
      // warna akhir pohon ditarik ke warna sasaran, bukan ke warna foto asalnya, supaya satu sabuk pohon tidak belang
      const samakan = (J, c) => { const q = c.map((v, k) => v * (k > 1 ? .72 : 1) / J.rata[k]), tr = Math.min(1.2, Math.max(.62, .3 * q[0] + .6 * q[1] + .1 * q[2])); const w = q.map(e => tr * Math.min(1.4, Math.max(.7, 1 + (e / tr - 1) * .8))); w[0] = Math.max(w[0], w[1] * .9); w[2] = Math.min(w[2], (w[0] + w[1]) * .47); return w; }; // batas supaya tidak ada pohon hijau zamrud
      // umur: sebagian kecil berdaun muda, tua kusam, berdebu, atau mengering. Selisihnya kecil supaya tidak belang, dan tetangga ikut nada yang sama (g)
      const umur = (x, z) => { const a = hs(x, z, 31), g = halus(x / 45, z / 45, 32) - .5, v = .88 + .22 * hs(x, z, 5) + .14 * g, k = a < .06 ? [1.10, 1.06, .92] : a < .20 ? [.82, .84, .92] : a < .215 ? [1.24, .95, .86] : a < .34 ? [1.09, 1.0, 1.0] : [1, 1, 1]; return k.map((e, i) => e * v * (i === 0 ? 1 + .14 * g : i === 2 ? 1 - .12 * g : 1)); }, warnai = (w, x, z) => { const u = umur(x, z); return w.map((e, i) => e * u[i]); };
      const hsl = { paket: 0, tambahan: 0, lewat: 0, jenis: {} }, taruh = (jenis, x, z, s, e = {}) => { if (tutup(x, z) || Math.abs(x) > 479 || Math.abs(z) > 479) { hsl.lewat++; return false; } const q = diU(x, z); if (q >= 0) isi[q] = 1; D.push({ jenis, x, z, s, putar: hs(x, z, 1) * 6.283, acak: hs(x, z, 2), ...e }); hsl.jenis[jenis] = (hsl.jenis[jenis] || 0) + 1; return true; };
      const kaki = [];
      for (const [x, z, t, l, r, g, b] of paket.pohon || []) {
        if (kelas && kelas(x, z) === 6) { tutup(x, z); hsl.lewat++; continue; } // tertutup() tetap ditanya sekali per pohon paket: tempat.js menghitung panggilannya
        // jenis dari bentuk dan warna; angka acak tetap per letak supaya hasilnya selalu sama
        const n = hs(x, z, 3), n2 = hs(x, z, 4), nisbah = t / Math.max(.5, l), lum = Math.min(.355, .3 * r + .59 * g + .11 * b), hijau = g - (r + b) / 2, kuning = r - b, coklat = r > g * 1.02; let j;
        if (t < 2.2 || (t < 3.4 && l < 3.6)) j = coklat ? (n < .5 ? 'semakkering' : 'ilalang') : lum > .345 && kuning > .14 ? (n < .5 ? 'alang' : 'ilalang') : n < .55 ? 'belukar' : 'semak';
        else if (coklat && hijau < .03) j = t > 5 ? (n < .35 ? 'kering' : n < .7 ? 'ranggas' : 'trembesi') : 'semakkering';
        else if (t < 5.2) j = n < .42 && lum > .27 ? 'pisang' : l > 4.4 ? 'terang' : n < .7 ? 'terang' : 'muda';
        else if (nisbah > 1.95) j = l < 6.5 && n < .3 ? 'kelapa' : n2 < .55 ? 'tinggi' : 'sengon';
        else if (nisbah > 1.45) j = kuning > .15 && lum > .32 && n < .5 ? 'bambu' : n < .32 ? 'tinggi' : n < .45 ? 'sengon' : lum < .29 ? 'gelap' : 'lebat';
        else if (nisbah < .82) j = kuning > .16 ? 'trembesi' : n < .5 ? 'rindang' : 'gelap';
        else j = lum < .27 ? (n < .6 ? 'gelap' : 'lebat') : lum > .345 ? (n < .4 ? 'terang' : n < .6 ? 'bambu' : 'rindang') : ['mangga', 'lebat', 'rindang', 'mangga', 'trembesi'][n * 5 | 0];
        const J = JENIS[j], s = Math.max(.3, t / J.H) * (j === 'belukar' ? .8 : 1), lb = Math.min(1.55, Math.max(.72, l / (J.l[1] * s))) * (.94 + .12 * n2), w = samakan(J, [r, g, b].map((e, k) => e * .4 + [.755, 1.03, .515][k] * lum * .6)), kecil = t < 3.4; if (taruh(j, x, z, s, { lb: kecil ? Math.min(1.7, lb * (1.05 + .4 * n2)) : lb, warna: warnai(w, x, z) })) { hsl.paket++; if (kelas && !kecil && kelas(x, z) === 3) kaki.push([x, z, l]); }
      }
      const boleh = c => c === 0 || c === 2 || c === 3 || c === 4, tambah = (j, x, z, s, e) => taruh(j, x, z, s, e) && hsl.tambahan++;
      // semak dan ilalang di kaki pohon yang berdiri di rumput, supaya tidak ada pohon yang tampak ditancapkan
      for (const [x, z, l] of kaki) { const a = hs(x, z, 41); if (a > .62 * tb) continue; const p = hs(x, z, 42) * 6.283, d = l * (.2 + .35 * hs(x, z, 43)), X = x + Math.cos(p) * d, Z = z + Math.sin(p) * d; if (kelas(X, Z) === 3) tambah(a < .3 ? 'belukar' : a < .48 ? 'ilalang' : 'semakkering', X, Z, .4 + .4 * hs(x, z, 44)); }
      // tepi rel: ilalang dan semak kering paling banyak, rumpun pisang bergerombol, sedikit semak hijau. Jalur balas dilompati keluar sampai bertemu rumput
      for (const jl of paket.jalur || []) if (jl.jenis === 'rel') { const T = jl.titik; let sisa = 0; for (let i = 0; i + 1 < T.length; i++) { const [ax, , az] = T[i], [bx, , bz] = T[i + 1], L = Math.hypot(bx - ax, bz - az) || 1, ux = (bx - ax) / L, uz = (bz - az) / L; let d = sisa; for (; d < L; d += 1.5 / Math.max(.05, tb)) for (const sg of [-1, 1]) { const px = ax + ux * d, pz = az + uz * d, a = hs(px, pz, 6 + sg), k = halus(px / 16, pz / 16, 3 + sg), k2 = halus(px / 9, pz / 9, 13 + sg); let f = 4.6 + 5 * hs(px, pz, 8 + sg), x = 0, z = 0, ok = !kelas; for (let q = 0; q < 4 && (q === 0 || !ok); q++) { x = px - uz * f * sg; z = pz + ux * f * sg; ok = !kelas || boleh(kelas(x, z)); if (!ok) f += 3; } if (!ok || (tinggi && Math.abs(tinggi(x, z) - T[i][1]) > 9)) continue; const r = hs(x, z, 9), sw = kelas && kelas(x, z) === 2;
        if (k > .6 && a < .42 && !sw) tambah('pisang', x, z, .62 + r * .4); else if (a < (k2 > .5 ? .55 : .16)) tambah(r < .72 ? 'ilalang' : 'alang', x, z, sw ? .25 + r * .25 : .36 + r * .42); else if (a < .62) tambah('semakkering', x, z, .34 + r * .4); else if (a < .67 && !sw) tambah('belukar', x, z, .3 + r * .35); else if (a < .73) tambah('semak', x, z, .32 + r * .4); else if (a < .737 && f > 7 && !sw) tambah('bambu', x, z, .7 + r * .3); else if (a < .755 && f > 6 && !sw) tambah('muda', x, z, .7 + r * .5);
          // rumpun kecil menyambung semak supaya tepinya tidak berupa titik-titik lepas
          if (k2 > .36) for (let q = 0; q < 2; q++) { const e = hs(x, z, 50 + q), X = x + 3 * (hs(x, z, 52 + q) - .5), Z = z + 3 * (hs(x, z, 54 + q) - .5); if (e < .75 && (!kelas || boleh(kelas(X, Z)))) tambah(e < .34 ? 'ilalang' : e < .6 ? 'semakkering' : 'belukar', X, Z, .15 + .2 * hs(x, z, 56 + q)); } } sisa = d - L; } }
      if (kelas) {
        // pematang: rumput tinggi dan semak kecil bergerombol, tanpa pisang
        for (let j = 0; j < 480; j++) for (let i = 0; i < 480; i++) { const x = (i - 240) * 2 + hs(i, j, 11) * 2, z = (j - 240) * 2 + hs(i, j, 12) * 2, a = hs(i, j, 13); if (a > .06 * tb || kelas(x, z) !== 2 || a > (halus(x / 14, z / 14, 15) > .6 ? .06 : .012) * tb) continue; const r = hs(i, j, 14), m = hs(i, j, 16); tambah(m < .45 ? 'alang' : m < .75 ? 'ilalang' : m < .9 ? 'semakkering' : 'semak', x, z, .16 + r * .2); }
        // hutan yang jarang diisi supaya kanopinya menyambung; rumput diberi ilalang dan semak berkelompok
        const HT = ['gelap', 'lebat', 'mangga', 'gelap', 'trembesi', 'rindang', 'lebat', 'bambu', 'tinggi', 'sengon', 'pisang', 'terang', 'kelapa', 'mangga'], SM = ['ilalang', 'belukar', 'ilalang', 'semakkering', 'alang', 'ilalang', 'semak', 'belukar', 'ilalang', 'muda', 'pisang', 'semakkering'], kosong = (x, z, k) => { for (let b = -k; b <= k; b++) for (let a = -k; a <= k; a++) { const q = diU(x + a * U, z + b * U); if (q >= 0 && isi[q]) return false; } return true; };
        for (let j = 0; j < 128; j++) for (let i = 0; i < 128; i++) { const x = (i - 64 + .15 + .7 * hs(i, j, 21)) * 7.5, z = (j - 64 + .15 + .7 * hs(i, j, 22)) * 7.5, c = kelas(x, z), a = hs(i, j, 23), r = hs(i, j, 24), g = halus(x / 38, z / 38, 25);
          if (c === 4) {
            if (kosong(x, z, 0) && a < .95 * tb) { const q = hs(i, j, 28), m = q < .012 ? 'kering' : q < .02 ? 'ranggas' : HT[hs(i, j, 26) * HT.length | 0], w = JENIS[m].tajuk ? samakan(JENIS[m], g > .66 ? [.285, .33, .175] : g > .45 ? [.265, .33, .165] : [.235, .305, .16]) : [1, 1, 1]; tambah(m, x, z, .62 + r * .5, { warna: JENIS[m].polos ? w : warnai(w, x, z) }); }
            // pinggir hutan: belukar menutup kolong ke arah luar
            for (const [p, q] of [[7, 0], [-7, 0], [0, 7], [0, -7]]) if (kelas(x + p, z + q) === 3) { const e = hs(x + p, z + q, 29); if (e < .8 * tb) tambah(e < .46 ? 'belukar' : e < .6 ? 'ilalang' : e < .7 ? 'semak' : 'semakkering', x + p * .75, z + q * .75, .5 + r * .45); }
          } else if (c === 3 && kosong(x, z, 0)) { const gg = halus(x / 19, z / 19, 33); if (a < (gg > .56 ? .8 : .07) * tb) { const m = SM[Math.min(.999, hs(i, j, 26) * .6 + .4 * halus(x / 26, z / 26, 34)) * SM.length | 0]; tambah(m, x, z, .36 + r * .5); if (gg > .62 && r < .5) tambah('ilalang', x + 2.6 * (hs(i, j, 35) - .5) * 2, z + 2.6 * (hs(i, j, 36) - .5) * 2, .34 + a * .5); } }
        }
      }
      return Object.assign(hsl, pohon(D, tinggi, opsi.luar == null ? 240 : opsi.luar));
    }
    const api = { lapang: (x, z, r) => mats.padi.setVector3('bersih', new B.Vector3(x, z, r)), opsi: o, mesh: M, material: mats, pohon, dariPaket, padi, perbarui, atur, mutu, jumlahDekat: 0, jumlahPadi: 0, jumlahPohon: 0, jumlahGerombol: 0, halangan: new Float32Array(0), jumlahHalangan: 0, ikat: C => { for (const k in mats) if (k !== 'bayang') C.ikat(mats[k]); }, _d: 1, _p: 1, sembunyi: (k, v = true) => { mati[k] = v; if (k === 'jauh') api.sembunyi('inti', v); if (M[k]) { const w = wadah[k === 'inti' ? 'jauh' : k]; M[k].setEnabled(!v && !(cahayaNyala && k === 'bayang') && (k === 'padi' || !!(w && w.n > 0))); } }, buang: () => { scene.onBeforeRenderObservable.remove(pulih); for (const k in M) M[k] && M[k].dispose(); for (const k in mats) mats[k].dispose(); tabel.dispose(); } };
    atur({ sunDir: o.sunDir || [.408, .809, -.423], kabut: [.78, .81, .84], haze: .00085, fogD: .0001, fogK: .03, tajam: .72, cahaya: .34, terang: .97, time: 0, angin: 1, lembut: 0 }); dulukan();
    return api;
  }
  const muat = (scene, jalur = './') => new Promise((ok, gagal) => { const B = window.BABYLON, t = new B.Texture(jalur + 'atlas-tanaman2.webp', scene, { noMipmap: false, invertY: false, samplingMode: 3, onLoad: () => ok(t), onError: m => gagal(Error('atlas-tanaman2.webp gagal dimuat. ' + (m || ''))) }); t.wrapU = t.wrapV = 0; t.anisotropicFilteringLevel = 4; });
  window.Tanaman = { ATLAS, JENIS, NAMA, PADI, muat, buat, pola };
})();
