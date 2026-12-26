/* R6: people in 63 provinces (census of 1 April 2019, source `gso`), and how they are shared among the 25 cities of data/r5-cities-and-roads.js (each province goes to the nearest city in a straight line).
   People: millions around each city. Rent: billion VND a month for a warehouse there (invented). Far: shortest ways by road between all cities. */
const People = {"Buon Ma Thuot": 1.9, "Ca Mau": 2.1, "Can Tho": 8.7, "Da Lat": 2.5, "Da Nang": 2.6, "Dien Bien": 0.6, "Dong Hoi": 0.9, "HCMC": 21.4, "Hai Phong": 5.2, "Hanoi": 16.8, "Hue": 1.8, "Kon Tum": 0.5, "Lang Son": 1.6, "Lao Cai": 2.0, "Nha Trang": 1.2, "Ninh Binh": 6.7, "Phan Thiet": 1.2, "Pleiku": 1.5, "Quang Ngai": 1.2, "Quy Nhon": 2.4, "Rach Gia": 1.7, "Son La": 2.1, "Thanh Hoa": 3.6, "Vinh": 4.6, "Vung Tau": 1.1}, Rent = {"Buon Ma Thuot": 5, "Ca Mau": 5, "Can Tho": 6, "Da Lat": 5, "Da Nang": 6, "Dien Bien": 5, "Dong Hoi": 5, "HCMC": 9, "Hai Phong": 6, "Hanoi": 8, "Hue": 5, "Kon Tum": 5, "Lang Son": 5, "Lao Cai": 5, "Nha Trang": 5, "Ninh Binh": 5, "Phan Thiet": 5, "Pleiku": 5, "Quang Ngai": 5, "Quy Nhon": 5, "Rach Gia": 5, "Son La": 5, "Thanh Hoa": 5, "Vinh": 5, "Vung Tau": 5};
const Far = (() => { const C = Object.keys(Cities), D = Object.fromEntries(C.map(a => [a, Object.fromEntries(C.map(b => [b, a === b ? 0 : Infinity]))])); Roads.forEach(([a, b, k]) => { D[a][b] = D[b][a] = k; }); C.forEach(k => C.forEach(a => C.forEach(b => { if (D[a][k] + D[k][b] < D[a][b]) D[a][b] = D[a][k] + D[k][b]; }))); return D; })();
Store.files['cities.csv'] = 'city,people,rent\n' + Object.keys(People).map(c => [c, People[c], Rent[c]].join(',')).join('\n') + '\n';
Store.files['far.csv'] = ['city', ...Object.keys(People)].join(',') + '\n' + Object.keys(People).map(a => [a, ...Object.keys(People).map(b => Far[a][b])].join(',')).join('\n') + '\n';
Store.files['provinces.csv'] = `province,people,north,east
An Giang,1908352,10.39,105.44
Bac Giang,1803950,21.27,106.19
Bac Kan,313905,22.15,105.83
Bac Lieu,907236,9.29,105.72
Bac Ninh,1368840,21.19,106.08
Ba Ria - Vung Tau,1148313,10.5,107.17
Ben Tre,1288463,10.24,106.38
Binh Dinh,1486918,13.78,109.22
Binh Duong,2426561,10.98,106.65
Binh Phuoc,994679,11.53,106.9
Binh Thuan,1230808,10.93,108.1
Ca Mau,1194476,9.18,105.15
Can Tho,1235171,10.03,105.77
Cao Bang,530341,22.67,106.26
Dak Lak,1869322,12.67,108.04
Dak Nong,622168,12.0,107.69
Da Nang,1134310,16.05,108.2
Dien Bien,598856,21.39,103.02
Dong Nai,3097107,10.95,106.82
Dong Thap,1599504,10.46,105.63
Gia Lai,1513847,13.98,108.0
Ha Giang,854679,22.82,104.98
Hai Duong,1892254,20.94,106.33
Hai Phong,2028514,20.86,106.68
Ha Nam,852800,20.54,105.91
Hanoi,8053663,21.03,105.85
Ha Tinh,1288866,18.34,105.91
Hau Giang,733017,9.78,105.47
Hoa Binh,854131,20.82,105.34
Hung Yen,1252731,20.65,106.05
Khanh Hoa,1231107,12.24,109.19
Kien Giang,1723067,10.01,105.08
Kon Tum,540438,14.35,108.0
Lai Chau,460196,22.4,103.46
Lam Dong,1296906,11.94,108.44
Lang Son,781655,21.85,106.76
Lao Cai,730420,22.48,103.97
Long An,1688547,10.54,106.41
Nam Dinh,1780393,20.42,106.17
Nghe An,3327791,18.67,105.69
Ninh Binh,982487,20.25,105.97
Ninh Thuan,590467,11.57,108.99
Phu Tho,1463726,21.32,105.4
Phu Yen,872964,13.09,109.3
Quang Binh,895430,17.47,106.6
Quang Nam,1495812,15.57,108.47
Quang Ngai,1231697,15.12,108.8
Quang Ninh,1320324,20.95,107.08
Quang Tri,632375,16.82,107.1
Soc Trang,1199653,9.6,105.97
Son La,1248415,21.33,103.91
Tay Ninh,1169165,11.31,106.1
Thai Binh,1860447,20.45,106.34
Thai Nguyen,1286751,21.59,105.85
Thanh Hoa,3640128,19.81,105.78
HCMC,8993082,10.78,106.7
Thua Thien Hue,1128620,16.46,107.59
Tien Giang,1764185,10.36,106.36
Tra Vinh,1009168,9.93,106.34
Tuyen Quang,784811,21.82,105.21
Vinh Long,1022791,10.25,105.97
Vinh Phuc,1151154,21.31,105.6
Yen Bai,821030,21.7,104.87
`;
