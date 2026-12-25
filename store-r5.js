/* R5 and later lessons: 25 cities and 33 roads. The kilometers are rounded, and the hours are our estimate for a truck: the places are real, the plans made with them are not.
   Cities: name -> [degrees east, degrees north, side of the label: right, left, up, down, e: higher up]. Roads: [from, to, km, hours], usable in both directions. */
const Cities = Object.fromEntries(`Lao Cai,103.97,22.48,r
Dien Bien,103.02,21.39,e
Son La,103.91,21.33,u
Lang Son,106.76,21.85,r
Hanoi,105.85,21.03,l
Hai Phong,106.68,20.86,r
Ninh Binh,105.97,20.25,l
Thanh Hoa,105.78,19.81,l
Vinh,105.69,18.67,r
Dong Hoi,106.60,17.47,r
Hue,107.59,16.46,r
Da Nang,108.20,16.05,r
Quang Ngai,108.80,15.12,r
Quy Nhon,109.22,13.78,r
Nha Trang,109.19,12.24,r
Phan Thiet,108.10,10.93,r
HCMC,106.70,10.78,l
Kon Tum,108.00,14.45,l
Pleiku,108.00,13.88,l
Buon Ma Thuot,108.04,12.67,l
Da Lat,108.44,11.94,l
Vung Tau,107.08,10.35,r
Can Tho,105.77,10.03,d
Rach Gia,105.08,10.01,l
Ca Mau,105.15,9.18,r`.split('\n').map(l => { const [n, x, y, s] = l.split(','); return [n, [+x, +y, s]]; }));
const Roads = `Lao Cai,Hanoi,290,4.8
Dien Bien,Son La,150,4.3
Son La,Hanoi,300,6.7
Lang Son,Hanoi,155,2.8
Hanoi,Hai Phong,120,1.8
Hanoi,Ninh Binh,95,1.5
Hai Phong,Ninh Binh,125,2.8
Ninh Binh,Thanh Hoa,60,1.0
Thanh Hoa,Vinh,140,2.3
Vinh,Dong Hoi,200,3.6
Dong Hoi,Hue,165,3.0
Hue,Da Nang,100,2.0
Da Nang,Quang Ngai,130,2.0
Quang Ngai,Quy Nhon,175,3.5
Quy Nhon,Nha Trang,215,4.3
Nha Trang,Phan Thiet,230,3.8
Phan Thiet,HCMC,170,2.6
Da Nang,Kon Tum,290,8.3
Quang Ngai,Kon Tum,200,5.7
Kon Tum,Pleiku,50,1.1
Quy Nhon,Pleiku,160,4.0
Pleiku,Buon Ma Thuot,180,4.0
Nha Trang,Buon Ma Thuot,185,4.6
Nha Trang,Da Lat,135,3.4
Buon Ma Thuot,Da Lat,210,5.2
Phan Thiet,Da Lat,155,3.9
Da Lat,HCMC,310,6.9
Buon Ma Thuot,HCMC,350,7.8
Vung Tau,HCMC,100,1.7
HCMC,Can Tho,170,3.4
Can Tho,Rach Gia,115,2.6
Can Tho,Ca Mau,150,3.0
Rach Gia,Ca Mau,125,2.8`.split('\n').map(l => { const [a, b, k, h] = l.split(','); return [a, b, +k, +h]; });
Store.files['roads.csv'] = 'from,to,km,hours\n' + Roads.map(r => r.join(',')).join('\n') + '\n';
