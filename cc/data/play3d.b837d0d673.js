/* CC-Sim: 3D-Ansicht des Matches (HFH.P3D, m3d_data.js bis play3d.js), von tools/cc-schlank.py aus cc/index.html ausgelagert. Nicht von Hand ändern. */
// ---- m3d_data.js
/* 3D models: what every character version looks like in its hexagon lineup art (hfh-builder), read from the picture by
 * tools/models3d/extract2.py: p = hair, skin, shirt, second colour, accent, share of bare skin; c = the chest part of the
 * picture (x0, y0, x1, y1 in the atlas cell) that becomes the shirt texture; sl = sleeve colour, ab = bare arms; sh = colour below
 * the shirt; f = face rows and centre. */
(function (root) { 'use strict'; const HFH = root.HFH = root.HFH || {};
HFH.M3D_DATA = {"1101":{"p":["2d271c","f5c99b","24253b","393a53","ea904e",0.25],"c":[74,110,203,252],"sl":"f98b34","ab":0,"sh":"24253b","f":[42,104,146]},"1102":{"p":["b7b2a2","e7c2a8","363851","d7936b","d7936b",0.1],"c":[11,141,204,334],"sl":"313342","ab":1,"sh":"232434","f":[49,133,108]},"1103":{"p":["4a3727","e9c49e","272b44","765451","765451",0.02],"c":[26,105,183,261],"sl":"32334b","ab":0,"sh":"272b44","f":[31,99,105]},"1104":{"p":["493d32","f9debc","f69340","c06129","c06129",0.09],"c":[2,146,234,332],"sl":"dc762f","ab":0,"sh":"302d3c","f":[24,135,130]},"1105":{"p":["706d68","edc79a","272a42","47455b","e2ad87",0.13],"c":[0,122,220,321],"sl":"393b55","ab":0,"sh":"272a42","f":[16,113,109]},"1106":{"p":["453e36","edcda8","27293e","ec9d62","ec9d62",0.4],"c":[20,142,193,319],"sl":"f08131","ab":0,"sh":"27293e","f":[43,133,124]},"1107":{"p":["99896e","e6c5a2","2b2d44","4d485b","4d485b",0.32],"c":[0,142,234,326],"sl":"33354d","ab":0,"sh":"2b2d44","f":[24,132,113]},"1108":{"p":["44433f","f2d3ab","2b2d44","d77e3b","d77e3b",0.32],"c":[0,145,194,321],"sl":"38374b","ab":0,"sh":"2b2d44","f":[38,136,82]},"1109":{"p":["463d3a","f2d2ad","373954","23253a","da8954",0.03],"c":[0,150,187,347],"sl":"363852","ab":0,"sh":"23253a","f":[23,139,112]},"1110":{"p":["e78949","efceab","282d48","af714f","af714f",0.02],"c":[40,116,179,254],"sl":"2d314d","ab":0,"sh":"282d48","f":[50,110,110]},"1111":{"p":["f1e1b9","eeceae","2f344e","232438","de8751",0.02],"c":[0,135,187,339],"sl":"282b43","ab":0,"sh":"232438","f":[24,125,84]},"1112":{"p":["4a4835","ebbe96","232740","e49158","e49158",0.01],"c":[9,113,193,297],"sl":"252a43","ab":0,"sh":"ee8e3d","f":[25,105,101]},"1131":{"p":["322c20","f1c89b","569679","323c3b","323c3b",0.03],"c":[42,139,234,328],"sl":"bcbfbd","ab":0,"sh":"32353a","f":[43,131,144]},"1133":{"p":["4d3828","ecc69f","67a78c","3b5e50","3b5e50",0.01],"c":[0,128,216,313],"sl":"d0d0d0","ab":0,"sh":"3b5e50","f":[25,119,108]},"1134":{"p":["45342a","f8dcba","f1f1ed","659984","659984",0.31],"c":[32,153,197,339],"sl":"f5f5f4","ab":0,"sh":"2c2e32","f":[62,145,128]},"1135":{"p":["f5e7c0","ecc396","6fa088","e6e6e5","4b5645",0.56],"c":[0,148,234,320],"sl":"e8e8e8","ab":0,"sh":"74563c","f":[19,137,134]},"1136":{"p":["433c36","f5d3ad","5da083","f9f9f9","c4c9c6",0.05],"c":[14,149,225,326],"sl":"f7f7f7","ab":0,"sh":"5da083","f":[48,140,120]},"1139":{"p":["2e3039","f3d0ac","67a288","e3e5e0","394941",0.27],"c":[14,165,214,346],"sl":"5c8a75","ab":0,"sh":"343637","f":[36,154,150]},"1140":{"p":["ea8d4d","f1d3b0","63a68a","e8e9e8","395b4d",0.02],"c":[0,144,186,328],"sl":"eaeaea","ab":0,"sh":"e1e1e1","f":[43,135,81]},"1141":{"p":["eedeb3","f4d8ba","63ac8d","e1e3e2","343c3b",0.02],"c":[0,120,176,335],"sl":"e0e0e1","ab":0,"sh":"3a393c","f":[17,111,86]},"1142":{"p":["4b4e3d","eed0ac","64a78b","497664","497664",0.23],"c":[51,150,202,301],"sl":"6cab90","ab":0,"sh":"bab9b5","f":[78,144,127]},"1201":{"p":["377458","f0d6bb","f3f6f6","c6d3d7","599083",0.0],"c":[95,141,217,256],"sl":"cfdbde","ab":0,"sh":"599083","f":[86,136,159]},"1202":{"p":["2f3228","eecaab","f7f9fa","cfdbdf","7da5a2",0.03],"c":[5,139,234,321],"sl":"dce5e7","ab":0,"sh":"7da5a2","f":[27,129,123]},"1203":{"p":["8c635c","fad3b9","eff2f3","a3c2bf","577f7b",0.41],"c":[16,126,208,313],"sl":"edf0f1","ab":0,"sh":"8bc2b7","f":[12,116,136]},"1204":{"p":["382626","f0c8a5","c1d2d7","f5f7f8","6e9d9a",0.01],"c":[3,115,180,292],"sl":"e6ecee","ab":0,"sh":"6e9d9a","f":[31,108,92]},"1206":{"p":["83725e","f6d6b8","f6f8f9","d0dadf","7faaa4",0.0],"c":[19,108,178,266],"sl":"f9f9fa","ab":0,"sh":"7faaa4","f":[33,102,99]},"1207":{"p":["525355","f5d4af","b4dbd5","6ca69e","6ca69e",0.3],"c":[40,113,185,257],"sl":"8bcec2","ab":0,"sh":"344041","f":[44,107,113]},"1212":{"p":["363635","f0d2ae","f3f5f6","ccd7dd","84b0ad",0.0],"c":[0,132,201,323],"sl":"e2e9ec","ab":0,"sh":"84b0ad","f":[27,122,91]},"1213":{"p":["4a4140","f6d9b5","f3f5f6","b9c9cf","64948f",0.26],"c":[40,128,224,312],"sl":"f7faf9","ab":0,"sh":"99bfc1","f":[40,120,132]},"1216":{"p":["806247","ebc298","f7f9f9","c4d1d6","67a099",0.2],"c":[0,148,198,347],"sl":"ebf0f2","ab":0,"sh":"9db2b9","f":[13,136,130]},"1231":{"p":["604e4f","efd1b5","8dc68e","3f6955","3f6955",0.08],"c":[0,137,167,334],"sl":"76b8ae","ab":0,"sh":"d5e1e2","f":[19,127,43]},"1234":{"p":["312221","f0c6a3","77a18c","b2d5b5","5c6d53",0.48],"c":[9,151,188,330],"sl":"5c8187","ab":0,"sh":"5c6d53","f":[66,144,99]},"1246":{"p":["d7ca8e","e5ba91","9ed395","64916c","64916c",0.03],"c":[0,128,222,320],"sl":"649069","ab":0,"sh":"64916c","f":[21,119,110]},"1301":{"p":["302e2e","eaba9d","e74e4d","90262a","90262a",0.08],"c":[12,137,183,307],"sl":"d4544b","ab":0,"sh":"90262a","f":[56,130,98]},"1302":{"p":["443f3a","e7ba91","dd464a","90262c","90262c",0.05],"c":[0,134,214,314],"sl":"df474c","ab":0,"sh":"94232a","f":[18,124,93]},"1303":{"p":["916f55","f2d1bb","bd3a41","d3dadf","4a3034",0.4],"c":[28,126,234,318],"sl":"dbe1e4","ab":0,"sh":"4a3034","f":[18,117,142]},"1304":{"p":["e0ce9b","ecc29c","e14a4d","6a292b","6a292b",0.09],"c":[0,132,234,321],"sl":"e54d4f","ab":0,"sh":"6a292b","f":[18,122,115]},"1305":{"p":["766151","eecaac","bb3138","ec696d","ec696d",0.08],"c":[0,153,185,339],"sl":"9b272c","ab":0,"sh":"52262a","f":[18,141,86]},"1306":{"p":["39363a","f6d3b8","dd494c","88282a","88282a",0.37],"c":[23,116,186,279],"sl":"ed5554","ab":0,"sh":"88282a","f":[38,109,105]},"1307":{"p":["7a5d54","e9bfa5","b33136","eb5b5e","eb5b5e",0.21],"c":[0,148,179,348],"sl":"dc4c4f","ab":0,"sh":"4a383d","f":[15,136,113]},"1309":{"p":["a6a5a3","f2ceb5","ce3c40","efefee","387b63",0.09],"c":[6,111,177,282],"sl":"d74646","ab":0,"sh":"387b63","f":[30,104,92]},"1311":{"p":["c0b9b4","f9dec8","de4a4e","743136","743136",0.06],"c":[0,134,205,334],"sl":"a42d32","ab":0,"sh":"942228","f":[21,124,95]},"1312":{"p":["373941","e8c0a7","eae9e8","9d393b","9d393b",0.26],"c":[11,128,190,307],"sl":"ecebe9","ab":0,"sh":"992429","f":[43,121,101]},"1331":{"p":["4c3d2f","f3cb9f","355aa8","31313e","31313e",0.01],"c":[0,142,189,339],"sl":"2f3138","ab":0,"sh":"2f313c","f":[20,131,96]},"1333":{"p":["87614d","f4d7be","9d3439","6679a8","6679a8",0.39],"c":[6,132,234,325],"sl":"323439","ab":0,"sh":"aaadb2","f":[22,122,121]},"1335":{"p":["5b5342","edcdb0","244b8d","433338","617cc3",0.16],"c":[0,157,218,339],"sl":"2e4365","ab":0,"sh":"433338","f":[18,145,102]},"1341":{"p":["bab4b2","f3d7c0","3156a0","728dce","728dce",0.24],"c":[0,139,160,300],"sl":"313037","ab":0,"sh":"792a28","f":[62,132,80]},"1401":{"p":["5a5847","eec8a8","7aa5c4","e7e7e7","4a5461",0.26],"c":[3,123,187,307],"sl":"76a3c6","ab":0,"sh":"e4e4e4","f":[35,115,95]},"1403":{"p":["7c6557","eecaab","efefef","698eaa","698eaa",0.14],"c":[0,144,208,324],"sl":"6992b3","ab":0,"sh":"698eaa","f":[28,134,97]},"1404":{"p":["8c694e","dfba9e","678ba6","d0d0d1","d0d0d1",0.21],"c":[0,142,222,327],"sl":"695b52","ab":1,"sh":"678ba6","f":[32,132,107]},"1405":{"p":["3b403c","eaccab","6c93b1","f0f0f0","cbccca",0.22],"c":[11,130,192,311],"sl":"77a7cb","ab":0,"sh":"f0f0f0","f":[44,123,102]},"1409":{"p":["807057","f1c59f","7aa6c6","e2e2e2","3c4e60",0.09],"c":[17,124,212,319],"sl":"79a9cc","ab":0,"sh":"d3d3d3","f":[31,116,115]},"1410":{"p":["4c4a42","f6c9a6","7da9c9","e8e9e9","415c75",0.1],"c":[8,133,215,320],"sl":"7fafd0","ab":0,"sh":"ececec","f":[31,124,115]},"1412":{"p":["3e3d39","f0caac","74a0c0","446682","446682",0.08],"c":[0,146,166,320],"sl":"c7c7c7","ab":0,"sh":"446682","f":[49,138,85]},"1501":{"p":["79664e","efc9a7","f1eff3","bec0c7","5a6f6f",0.02],"c":[0,117,193,308],"sl":"ececed","ab":0,"sh":"5a6f6f","f":[22,109,93]},"1502":{"p":["47454b","efc1a2","ebeaee","b5b9c1","436466",0.01],"c":[0,129,204,341],"sl":"e5e6e8","ab":0,"sh":"477274","f":[23,120,97]},"1503":{"p":["493f33","dbb18e","b6bac1","e4e4e8","3e5e5f",0.03],"c":[7,121,204,317],"sl":"d3d3d6","ab":0,"sh":"325b5c","f":[27,113,106]},"1506":{"p":["7d6144","f1cda9","edecf0","bec1c6","526e6f",0.01],"c":[0,123,188,337],"sl":"e0e0e3","ab":0,"sh":"b7bac3","f":[18,114,92]},"1507":{"p":["e6ded7","f7d4b4","edeaef","c0c2c9","486463",0.02],"c":[0,118,195,329],"sl":"babdc4","ab":0,"sh":"486463","f":[16,109,99]},"1508":{"p":["3c3f45","f0cdaa","eae7ec","bec1c7","4c6a69",0.11],"c":[5,144,206,323],"sl":"e8e7ea","ab":0,"sh":"4c6a69","f":[49,136,106]},"1511":{"p":["4a463f","edcbac","efedf1","c0c3ca","4f6666",0.09],"c":[10,140,221,326],"sl":"ededf0","ab":0,"sh":"b6b8bf","f":[39,131,116]},"1512":{"p":["f0e5c6","f4cdb0","ededf0","b7bac2","526d6e",0.02],"c":[0,127,172,343],"sl":"ecedee","ab":0,"sh":"b8bbc5","f":[21,118,81]},"1513":{"p":["36302c","e9c6a8","417272","2a4e4e","2a4e4e",0.06],"c":[0,139,176,322],"sl":"427373","ab":0,"sh":"2a4e4e","f":[47,131,80]},"1527":{"p":["d0b35a","e1b384","eae8ed","c0c2c7","586966",0.07],"c":[0,140,168,331],"sl":"eae9eb","ab":0,"sh":"586966","f":[29,130,52]},"1533":{"p":["41372d","dcb18c","4768ba","2b3c6f","2b3c6f",0.02],"c":[12,140,195,328],"sl":"2e468a","ab":0,"sh":"2b3c6f","f":[39,131,118]},"1536":{"p":["5f4830","efc8a4","3c5dac","94969b","94969b",0.01],"c":[19,124,208,309],"sl":"35519b","ab":0,"sh":"919398","f":[34,116,114]},"1537":{"p":["e8e2da","f0c6a4","426cb1","9ea1a7","2e425d",0.01],"c":[1,121,212,332],"sl":"bcbdbf","ab":0,"sh":"2e425d","f":[20,112,107]},"1557":{"p":["423328","eec18d","4f6fb9","324c90","324c90",0.02],"c":[0,154,234,337],"sl":"4568b7","ab":0,"sh":"304685","f":[22,142,134]},"1601":{"p":["544935","ebbe93","744764","f7f7f7","cfcece",0.0],"c":[0,125,195,318],"sl":"72425f","ab":0,"sh":"c4c3c3","f":[26,116,92]},"1603":{"p":["c8c0a6","e5c8a9","edebef","825271","825271",0.01],"c":[14,116,217,318],"sl":"8a5074","ab":0,"sh":"825271","f":[20,108,116]},"1604":{"p":["3f322e","e6b585","efefef","985c82","653c56",0.01],"c":[0,137,233,324],"sl":"91597b","ab":0,"sh":"653c56","f":[21,127,112]},"1605":{"p":["853a2f","edcca8","f8f7f7","6f435f","6f435f",0.04],"c":[0,154,232,334],"sl":"5e314e","ab":0,"sh":"6f435f","f":[17,142,95]},"1608":{"p":["38333f","eac298","f2f1f2","d1d0d1","784c69",0.01],"c":[21,124,202,305],"sl":"864b73","ab":0,"sh":"784c69","f":[38,117,112]},"1610":{"p":["7c604a","eccaaa","884d72","e8e7e8","b1acaf",0.06],"c":[0,148,184,339],"sl":"8f5678","ab":0,"sh":"cacaca","f":[26,137,98]},"1612":{"p":["99683d","f3cfac","864f72","ededed","cbcaca",0.03],"c":[0,143,177,340],"sl":"7f496d","ab":0,"sh":"d7d7d7","f":[21,132,85]},"1614":{"p":["513a31","eebf95","7d4768","f8f8f8","c9c8c9",0.19],"c":[53,130,194,270],"sl":"efeeee","ab":0,"sh":"7d4768","f":[63,124,124]},"1702":{"p":["3d3931","dfa97b","dadbdc","323538","323538",0.02],"c":[0,136,208,343],"sl":"373b3f","ab":0,"sh":"323538","f":[23,126,95]},"1703":{"p":["5e4a40","ebbea0","eeeff0","3f4245","3f4245",0.04],"c":[17,122,212,317],"sl":"ebecec","ab":0,"sh":"393d42","f":[29,114,115]},"1704":{"p":["d5d5d2","f1d1b1","3b3e42","e7e8e9","b6b6ae",0.02],"c":[39,112,198,270],"sl":"45484c","ab":0,"sh":"3b3e42","f":[37,106,119]},"1705":{"p":["49433f","efc89f","eff0f1","3f4042","3f4042",0.01],"c":[0,158,234,344],"sl":"3b3d3f","ab":0,"sh":"3f4042","f":[32,147,120]},"1707":{"p":["a1977c","edc19a","414345","e1e2e0","9b998b",0.31],"c":[57,113,187,271],"sl":"474948","ab":0,"sh":"414345","f":[38,107,137]},"1711":{"p":["80512f","f2bc8f","3a3b3d","e5e6e4","a48f75",0.3],"c":[26,143,197,323],"sl":"e4e5e3","ab":0,"sh":"3a3b3d","f":[44,134,130]},"1712":{"p":["5c5448","edc49a","e6e7e4","343537","343537",0.12],"c":[0,144,229,329],"sl":"3d4040","ab":0,"sh":"343537","f":[26,134,114]},"2001":{"p":["343532","f0c596","e9e9e8","424579","2c2f57",0.11],"c":[17,128,206,316],"sl":"ededeb","ab":0,"sh":"2c2f59","f":[38,120,112]},"2021":{"p":["393534","f6cbaa","34376a","edeeed","b9babd",0.13],"c":[9,145,169,331],"sl":"e4e4e3","ab":0,"sh":"34376a","f":[56,137,103]},"2201":{"p":["d69f60","eccba9","e3ba57","c99b31","c99b31",0.02],"c":[7,141,234,331],"sl":"dfb34a","ab":0,"sh":"53432c","f":[30,131,124]},"2202":{"p":["5d442c","e4b684","e5b547","bb8c22","bb8c22",0.14],"c":[19,146,212,333],"sl":"e7bb57","ab":0,"sh":"4c3d2c","f":[54,138,116]},"2203":{"p":["443f39","dcb08e","e0b248","b7881d","b7881d",0.05],"c":[0,147,234,338],"sl":"deb048","ab":0,"sh":"af811a","f":[23,136,116]},"2204":{"p":["5d5443","ebbf9c","e7b84f","cea03b","cea03b",0.01],"c":[28,107,207,286],"sl":"e0b24b","ab":0,"sh":"564424","f":[22,100,118]},"2205":{"p":["373534","e8ba8d","e6b954","cd9f37","cd9f37",0.13],"c":[16,131,223,327],"sl":"d9ae4b","ab":0,"sh":"493c2e","f":[32,122,120]},"2207":{"p":["483a33","ebbf9e","e6b749","bb8e24","bb8e24",0.08],"c":[38,136,203,301],"sl":"daac41","ab":0,"sh":"4e3e29","f":[57,129,121]},"2211":{"p":["856b4c","f3cfa9","e8e9e9","454141","454141",0.15],"c":[17,127,192,301],"sl":"e3e4e4","ab":0,"sh":"454141","f":[44,120,105]},"2301":{"p":["6b524d","ea9e98","f4f4f3","bfc0c1","735c61",0.02],"c":[0,146,230,316],"sl":"dddcdc","ab":0,"sh":"b8b9bb","f":[30,136,109]},"2510":{"p":["3d3c34","f1d4a9","c1bb39","dbdbd7","48462b",0.49],"c":[32,146,231,331],"sl":"cdc036","ab":0,"sh":"b0bac8","f":[49,138,135]},"2513":{"p":["83603a","f3d0a7","dfded9","cdc439","cdc439",0.09],"c":[0,158,234,346],"sl":"dcd291","ab":0,"sh":"3b3d2d","f":[25,146,102]},"2605":{"p":["e7e7e7","f7dac0","e7e7e7","87b4da","497aaa",0.0],"c":[48,135,234,319],"sl":"e0e1d8","ab":0,"sh":"8fc9f4","f":[41,127,147]},"2606":{"p":["795c4b","f4c8a9","e8e7ea","96c3e1","385a93",0.04],"c":[0,149,212,346],"sl":"e9e8eb","ab":0,"sh":"385a93","f":[25,138,102]},"2701":{"p":["cccbc8","f6d9b9","312c2c","e0dbd1","7c6f65",0.6],"c":[28,138,208,314],"sl":"302a2b","ab":0,"sh":"312c2c","f":[36,129,135]},"2702":{"p":["2f3235","ecc092","302a2b","e9e8e8","736b64",0.01],"c":[4,121,215,328],"sl":"312b2b","ab":0,"sh":"302a2b","f":[20,112,110]},"2704":{"p":["b27f55","b68055","322c2d","efefef","7f6b5f",0.01],"c":[54,93,217,256],"sl":"352f30","ab":0,"sh":"322c2d","f":[15,86,136]},"2705":{"p":["9c9483","f6d4b1","363133","2c2627","2c2627",0.27],"c":[41,112,222,293],"sl":"3c383a","ab":0,"sh":"2c2627","f":[26,105,132]},"2707":{"p":["d9b46b","ecc69d","302a2b","d4d3d2","7f7165",0.08],"c":[0,151,232,343],"sl":"302b2a","ab":0,"sh":"302a2b","f":[29,140,105]},"2710":{"p":["eed7a5","efd0a6","322b2c","473f40","473f40",0.18],"c":[0,152,234,346],"sl":"3c3637","ab":0,"sh":"322b2c","f":[13,140,111]},"2711":{"p":["9b8d81","f1cda6","322a2a","e8e6e1","746b64",0.29],"c":[0,143,220,330],"sl":"3e3432","ab":0,"sh":"322a2a","f":[15,132,89]},"2713":{"p":["725d48","f2c294","302a2b","eeeded","987f6d",0.11],"c":[14,146,233,334],"sl":"363030","ab":0,"sh":"302a2b","f":[42,137,124]},"2714":{"p":["3e3430","f2c598","342d2d","e3e3e2","746356",0.17],"c":[6,139,207,334],"sl":"373131","ab":0,"sh":"342d2d","f":[44,131,107]},"2715":{"p":["3d3b31","f6d0a5","eceaea","312e2f","a79a8f",0.09],"c":[11,119,206,314],"sl":"ebebeb","ab":0,"sh":"302c2c","f":[26,111,109]},"3101":{"p":["e68241","f6d5b2","a8c37e","bfd293","5e794a",0.09],"c":[6,140,177,310],"sl":"b4cc8b","ab":0,"sh":"5e794a","f":[59,133,92]},"3102":{"p":["755d51","f8d7c0","a4c07c","bdd292","577848",0.13],"c":[0,120,175,308],"sl":"b1c989","ab":0,"sh":"577848","f":[30,112,87]},"3103":{"p":["39332d","f0c9a9","bacf8e","9cb876","587544",0.16],"c":[0,124,186,312],"sl":"b3cb89","ab":0,"sh":"587544","f":[34,116,92]},"3104":{"p":["3f3a36","f3d1af","afc787","7d9960","496c40",0.21],"c":[0,126,161,289],"sl":"bcd093","ab":0,"sh":"496c40","f":[48,119,82]},"3105":{"p":["413624","e6be9b","adc782","799458","3c6139",0.12],"c":[31,126,205,305],"sl":"b2ca89","ab":0,"sh":"3c6139","f":[41,119,121]},"3106":{"p":["997262","edd0b2","b7ce8c","94b072","527346",0.09],"c":[0,128,184,318],"sl":"b5cb8c","ab":0,"sh":"527346","f":[16,118,106]},"3201":{"p":["4a4742","f7c696","efeff1","43629a","43629a",0.11],"c":[6,132,225,322],"sl":"385c9c","ab":0,"sh":"2a395a","f":[26,123,118]},"3202":{"p":["313239","f6d2aa","f5f5f4","334b7c","334b7c",0.03],"c":[2,113,195,306],"sl":"fafafa","ab":0,"sh":"c6c2bd","f":[21,105,99]},"3203":{"p":["363431","f6caa1","f0f0f2","334c7c","334c7c",0.07],"c":[0,127,182,317],"sl":"243962","ab":0,"sh":"334c7c","f":[36,119,87]},"3205":{"p":["323532","eec5a3","f5f5f4","32497e","32497e",0.01],"c":[0,136,197,341],"sl":"2f467f","ab":0,"sh":"32497e","f":[22,126,102]},"3206":{"p":["38302f","f2ceaf","f4f4f5","344f82","344f82",0.1],"c":[0,129,176,310],"sl":"3d63a6","ab":0,"sh":"344f82","f":[43,122,86]},"3210":{"p":["423734","e6c096","ececee","415f96","415f96",0.1],"c":[1,133,208,324],"sl":"3b5f9f","ab":0,"sh":"2a3859","f":[34,124,105]},"3212":{"p":["6f5f41","fadab9","3b5e96","323a57","323a57",0.08],"c":[2,120,207,324],"sl":"e2e3e7","ab":0,"sh":"323a57","f":[23,112,105]},"5001":{"p":["ee904c","f3d4b1","99bdd1","e8e1c2","628390",0.13],"c":[0,157,231,338],"sl":"a1c4d8","ab":0,"sh":"e9dcab","f":[42,147,112]},"5003":{"p":["654940","e6baa1","cdcbd6","c14358","c14358",0.1],"c":[22,112,208,302],"sl":"a5495e","ab":0,"sh":"a83c4e","f":[21,104,118]},"5004":{"p":["7f7c73","f0cc9d","6d96c1","b3cfdd","535a68",0.0],"c":[1,129,220,340],"sl":"85a7cc","ab":0,"sh":"535a68","f":[25,120,111]},"5005":{"p":["544a3d","be9b72","383334","8a6d49","8a6d49",0.28],"c":[0,161,229,342],"sl":"8d6e49","ab":1,"sh":"383334","f":[43,151,105]},"5101":{"p":["3d2e26","f5d1ac","b23137","ca4049","671f24",0.16],"c":[0,139,190,335],"sl":"962a2b","ab":0,"sh":"671f24","f":[34,130,80]},"5102":{"p":["ada797","f3d5b6","f9f8fa","adc8e4","6c94c0",0.09],"c":[0,158,224,347],"sl":"fafafa","ab":0,"sh":"6097d0","f":[46,148,107]},"5103":{"p":["e5ded6","edcdad","2c5a59","b0c2c8","b0c2c8",0.0],"c":[8,126,227,330],"sl":"2d5d5c","ab":0,"sh":"2c5a59","f":[22,117,118]},"5104":{"p":["71563b","f3cea9","325c5c","a29d90","a29d90",0.01],"c":[19,148,212,328],"sl":"2c5152","ab":0,"sh":"325c5c","f":[56,140,116]},"5201":{"p":["d3d1c7","efcdaa","695141","f3ead9","f3ead9",0.97],"c":[16,148,233,319],"sl":"754e29","ab":1,"sh":"e3e1e0","f":[41,139,129]},"5202":{"p":["3c3939","efc59e","558388","8cb9c6","335861",0.13],"c":[16,147,183,314],"sl":"4f7c8a","ab":0,"sh":"335861","f":[67,140,100]},"5203":{"p":["ddd8d1","f1cead","7e634a","f5e7c0","bcb08e",0.97],"c":[0,151,228,316],"sl":"f2ecc3","ab":1,"sh":"7e634a","f":[28,140,118]},"5204":{"p":["504532","c8a279","1e242e","40516a","40516a",0.66],"c":[30,142,171,282],"sl":"505e76","ab":1,"sh":"69798b","f":[75,136,101]},"5205":{"p":["906e57","e3b99d","363442","cec7c1","896b6f",0.57],"c":[0,157,234,330],"sl":"5b535d","ab":0,"sh":"bdc2b2","f":[13,144,116]},"5206":{"p":["966159","c89a8a","803456","cf4b86","cf4b86",0.63],"c":[2,155,228,334],"sl":"f6eac4","ab":1,"sh":"803456","f":[41,145,122]},"5301":{"p":["ecd5a5","f1d3b0","414155","9aaed7","303044",0.19],"c":[0,150,234,331],"sl":"383a50","ab":0,"sh":"303044","f":[26,139,105]},"5302":{"p":["352f2c","f1c79c","af3e44","5b4443","d1a36b",0.31],"c":[47,148,202,302],"sl":"b7564a","ab":0,"sh":"5b4443","f":[75,142,125]},"5303":{"p":["987455","e4c2a9","bbcdd0","739fa3","739fa3",0.14],"c":[0,139,234,330],"sl":"c4d6d7","ab":0,"sh":"659ea3","f":[18,128,119]},"5304":{"p":["6e6456","ebc8ac","54312e","3a1b1c","3a1b1c",0.01],"c":[0,144,234,330],"sl":"543330","ab":0,"sh":"3a1b1c","f":[15,133,110]},"5305":{"p":["3d3026","edcaa4","332e32","6d6363","6d6363",0.17],"c":[20,157,201,338],"sl":"353035","ab":0,"sh":"95999d","f":[71,150,111]},"5306":{"p":["aa7549","e0b9a4","3a425d","232b45","232b45",0.06],"c":[0,147,234,343],"sl":"4a485e","ab":0,"sh":"232b45","f":[21,136,115]},"5401":{"p":["463c3a","f0ceaf","d8dfe2","6eafac","6eafac",0.01],"c":[49,137,204,291],"sl":"fafafb","ab":0,"sh":"6eafac","f":[64,131,127]},"5402":{"p":["d2b665","f4cb99","b3b3b7","8f9095","d7e3e7",0.05],"c":[31,156,234,340],"sl":"aaabaf","ab":0,"sh":"8f9095","f":[54,147,138]},"5501":{"p":["434649","d8a785","192733","2f434f","2f434f",0.02],"c":[27,153,202,327],"sl":"314552","ab":0,"sh":"192733","f":[70,146,115]},"5502":{"p":["382b29","eec4a1","4e4d4b","333233","797270",0.19],"c":[26,149,229,334],"sl":"4d4c4b","ab":0,"sh":"333233","f":[53,141,128]},"5503":{"p":["3b3126","cc967c","dbe2ec","956855","956855",0.32],"c":[32,140,191,298],"sl":"e1e9f1","ab":0,"sh":"956855","f":[65,134,112]},"5504":{"p":["9a927f","f5cfaa","8a3744","672730","672730",0.01],"c":[2,145,222,328],"sl":"81333f","ab":0,"sh":"302b2c","f":[40,136,112]},"5505":{"p":["c8d1cc","f0d7b7","41373a","e9f3f4","a8b2b4",0.0],"c":[37,153,202,318],"sl":"30393a","ab":0,"sh":"dee9ea","f":[74,146,120]},"5506":{"p":["93896e","d7bba0","837058","b1a184","b1a184",0.29],"c":[29,143,220,325],"sl":"f5f1eb","ab":0,"sh":"837058","f":[52,135,125]},"5507":{"p":["6a4329","f2bc8f","e0dfd9","45474a","45474a",0.22],"c":[28,149,201,321],"sl":"eae9e2","ab":0,"sh":"494d51","f":[67,142,115]},"5601":{"p":["9e4035","e8cdae","f1ece5","c2bdad","685e58",0.23],"c":[41,152,225,334],"sl":"c8c5bd","ab":0,"sh":"c6c1b1","f":[64,144,133]},"5602":{"p":["c99841","c3a37f","a0977c","e4eae4","e4eae4",0.29],"c":[14,156,207,339],"sl":"b4a582","ab":1,"sh":"d2d3d1","f":[64,148,111]},"5603":{"p":["88776e","f3d0aa","5a6198","2f293e","2f293e",0.03],"c":[17,155,210,339],"sl":"636894","ab":0,"sh":"2f293e","f":[63,147,114]},"5701":{"p":["e2e2e4","f4d4ba","e3e3e7","afc6d1","729dc0",0.0],"c":[47,125,204,281],"sl":"e1dfe3","ab":0,"sh":"729dc0","f":[51,119,126]},"5702":{"p":["5a4035","ddc1a9","e7e0ce","d7d0bc","d7d0bc",0.48],"c":[6,149,229,328],"sl":"e3ded4","ab":1,"sh":"a29f8f","f":[43,140,118]},"5801":{"p":["c5a866","e4bd93","2b4063","b4c6cd","b4c6cd",0.1],"c":[20,144,225,331],"sl":"30466b","ab":0,"sh":"76a8bd","f":[47,136,123]},"5802":{"p":["c0bab7","deb69b","374c73","dbdbda","203458",0.23],"c":[35,146,234,326],"sl":"364c76","ab":0,"sh":"d8d9d9","f":[41,137,146]},"5901":{"p":["eb8643","bc936a","916f45","483827","483827",0.46],"c":[45,152,220,326],"sl":"756037","ab":0,"sh":"483827","f":[69,145,133]},"5902":{"p":["2c2e38","ddb394","c5c3c3","50473f","50473f",0.13],"c":[46,113,184,242],"sl":"e3e3e5","ab":0,"sh":"50473f","f":[51,107,115]},"5903":{"p":["42352e","f3d6b5","5e749b","303747","906e4c",0.0],"c":[26,137,191,302],"sl":"272934","ab":0,"sh":"3e414f","f":[58,130,109]},"6001":{"p":["453e37","f1c69c","c73f44","7c1d1e","7c1d1e",0.33],"c":[8,147,185,324],"sl":"c73a3f","ab":0,"sh":"7c1d1e","f":[63,140,97]},"6002":{"p":["342f22","efc496","333549","24242d","bb9e8d",0.16],"c":[70,140,234,324],"sl":"2e2e35","ab":0,"sh":"24242d","f":[52,132,162]},"6101":{"p":["2d2930","e5c2a1","322e33","ccccd4","d28546",0.03],"c":[56,155,193,283],"sl":"2c282c","ab":0,"sh":"da8636","f":[94,150,125]},"6102":{"p":["eae9ec","e8c8a3","d4d5e1","f2f2f3","858489",0.01],"c":[26,146,193,313],"sl":"f2f2f2","ab":0,"sh":"858489","f":[66,139,110]}};
})(this);

// ---- m3d_glb.js
/* 3D models from TRELLIS (full-body pictures of hfh-builder without props, D:\2nd Brain\HFH 3D\Modelle_neu), rigged with
 * Make-It-Animatable and tools/rig/heat_rig.py, packed by tools/models3d/glb_pack.py into models/mNN.json next to the page:
 * the character versions that have one (at: the file of each). fit: share of a standing height (none since the rigs). */
(function (root) { 'use strict'; const HFH = root.HFH = root.HFH || {};
HFH.M3D_GLB = {base: '/3d/models/', rev: {'m12.json': 4}, files: ["m00.json", "m01.json", "m02.json", "m03.json", "m04.json", "m05.json", "m06.json", "m07.json", "m08.json", "m09.json", "m10.json", "m11.json", "m12.json", "m13.json", "m14.json", "m15.json", "m16.json", "m17.json", "m18.json", "m19.json", "m20.json", "m21.json", "m22.json", "m23.json", "m24.json"],
  ids: [1101, 1102, 1103, 1104, 1105, 1106, 1107, 1108, 1109, 1110, 1111, 1112, 1131, 1133, 1134, 1135, 1136, 1139, 1140, 1141, 1142, 1201, 1202, 1203, 1204, 1206, 1207, 1212, 1213, 1216, 1231, 1234, 1246, 1301, 1302, 1303, 1304, 1305, 1306, 1307, 1309, 1311, 1312, 1331, 1333, 1335, 1341, 1401, 1403, 1404, 1405, 1409, 1410, 1412, 1501, 1502, 1503, 1506, 1507, 1508, 1511, 1512, 1513, 1527, 1533, 1536, 1537, 1557, 1601, 1603, 1604, 1605, 1608, 1610, 1612, 1614, 1702, 1703, 1704, 1705, 1707, 1711, 1712, 2001, 2021, 2201, 2202, 2203, 2204, 2205, 2207, 2211, 2301, 2510, 2513, 2605, 2606, 2701, 2702, 2704, 2705, 2707, 2710, 2711, 2713, 2714, 2715, 3101, 3102, 3103, 3104, 3105, 3106, 3201, 3202, 3203, 3205, 3206, 3210, 3212, 5001, 5003, 5004, 5005, 5101, 5102, 5103, 5104, 5201, 5202, 5203, 5204, 5205, 5206, 5301, 5302, 5303, 5304, 5305, 5306, 5401, 5402, 5501, 5502, 5503, 5504, 5505, 5506, 5507, 5601, 5602, 5603, 5701, 5702, 5801, 5802, 5901, 5902, 5903, 6001, 6002, 6101, 6102, 9000],
  at: [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 2, 2, 2, 2, 2, 2, 2, 2, 3, 3, 3, 3, 3, 3, 3, 3, 4, 4, 4, 4, 4, 4, 4, 4, 5, 5, 5, 5, 5, 5, 5, 5, 6, 6, 6, 6, 6, 6, 6, 7, 7, 7, 7, 7, 7, 7, 7, 8, 8, 8, 8, 8, 8, 8, 9, 9, 9, 9, 9, 9, 10, 10, 10, 10, 10, 10, 11, 11, 11, 11, 11, 11, 11, 12, 12, 12, 12, 12, 12, 12, 13, 13, 13, 13, 13, 13, 13, 14, 14, 14, 14, 14, 14, 14, 15, 15, 15, 15, 15, 15, 15, 15, 16, 16, 16, 16, 16, 16, 17, 17, 17, 17, 17, 17, 17, 18, 18, 18, 18, 18, 19, 19, 19, 19, 19, 20, 20, 20, 20, 20, 21, 21, 21, 21, 21, 21, 22, 22, 22, 22, 22, 22, 22, 23, 23, 23, 23, 24],
  fit: {}};
})(this);

// ---- m3d_anim.js
/* The game's own motions for the rigged models (06.11.2026): clips of HAIKYU!! FLY HIGH, exported with AssetStudioMod onto
 * Shirabu's skeleton (3ds Max Biped, the same for every character) and taken onto the page's 22 bones by
 * tools/models3d/game/anim_build.py. Per clip: n frames at fps; q: per frame and bone the turn against the rest pose as a
 * quaternion (w, x, y, z) x 32767, in figure space (x right, y forward, z up); h: per frame the shift of the hips x 10000 in
 * head-to-toe units of the skeleton; z: per frame the height of the jump x 1000 in figure units (the clips stay in place, the
 * height comes from the time in the air: h = g T^2 / 8); c: frame of the ball contact (null: no ball). Several clips of one
 * action are picked at random. models: the character versions whose model on the page comes from the game (models/mNN.json,
 * replaced on 06.11.2026 by tools/models3d/game/hfh_convert.py): only these share the game's rest pose, so only they play the clips;
 * the TRELLIS models keep the page's own poses. */
(function (root) { 'use strict'; const HFH = root.HFH = root.HFH || {};
HFH.M3D_ANIM = {"v":1,"models":[1101,1102,1103,1104,1105,1106,1107,1108,1109,1110,1111,1112,1201,1202,1203,1204,1206,1207,1212,1213,1216,1301,1302,1303,1304,1305,1306,1307,1309,1311,1312,1401,1403,1404,1405,1409,1410,1412,1501,1502,1503,1506,1507,1508,1511,1512,1513,1527,1601,1603,1604,1605,1608,1610,1612,1614,1702,1703,1704,1705,1707,1711,1712,2001,2021,2201,2202,2203,2204,2207,2211,2301,2510,2513,2605,2606,2701,2702,2704,2705,2707,2710,2711,2713,2714,2715,3101,3102,3103,3104,3105,3106,3201,3202,3203,3205,3206,3210,3212,9000],"fps":25.0,"clips":{"run":[{"name":"Run_Left","n":17,"c":null,"q":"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","h":"EwDn/7H8VAAdAML8ugCzAKj9QQG6AZ/+rQGqAiv/rwFAA9j+hQGrA8b9SAEEBOL83wAqBMD8wwC0A0r9AAH1Ahb+IQFjAsL+8QDoAej+WwCDAVL+HQDPAHj9EwDn/7H8EwDn/7H8","z":"AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=="}],"walk":[{"name":"Walk_Left","n":25,"c":null,"q":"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","h":"AADu/wr/CQDl/yb/GADW/z3/KwDH/1f/QQC4/3r/WACp/6b/ZACQ/7f/YgBq/6v/WwBE/5H/TgAu/3P/OAA4/0j/IwBd/x//HAB2/xf/KwCB/zX/QQCI/1v/SwCQ/4D/RwCX/6X/MwCc/77/KACZ/8H/HgCO/7f/EwCD/6b/CwCD/4X/BACu/1b/AADf/x7/AADu/wr/","z":"AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="}],"receive":[{"name":"catch_slow_medium_middle_front_stable","n":26,"c":10,"q":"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","h":"AAAG/jv86f8H/rr81f8R/hn9xv8g/v/8uv8x/nH8tf9E/sT7uv9X/kv7xv9r/u361f+G/qX65P+f/nj68/+7/ln68v/Z/ib67f/3/hT68f8V/6r69v80/+v7+v9R/zv9AABu/+f9AACF/7X9BACf/zb9BgCz/4f8AADI//b7AADX/wL8AADj/yz8AADr/2X8AADu/5z8AADu/6X8","z":"AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=="},{"name":"catch_fast_slow_near_front_stable","n":33,"c":7,"q":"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","h":"AAAG/jv8AQAG/q/5BgAG/ob2BgAG/pP0BgAG/ovzBgAG/hLzDQAG/r3yDwAG/l7yEwAG/ibyGAAG/iPyHwAG/hjyGQAG/mryGQAG/kTzFQAG/kf0DgAG/kH1BgAG/j/2AAAG/k73/f8G/lX49v8G/iP58/8G/s357f8G/mb67f8G/vP67f8G/nj77v8G/u778P8G/k/88/8G/pj8+P8G/sz8+f8G/uf89/8G/ur88v8G/t387f8G/sr85/8G/rj85/8G/rj8","z":"AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA"}],"save":[{"name":"catch_slow_low_near_front_Instability","n":64,"c":8,"q":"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","h":"AAAG/jv8AADW/bX7AwCi/YT6DgCL/RT5MQCs/XX3agAM/on1mgBl/vbzrgCN/ljzwQCc/rryyABH/k/ywACR/SbytACu/PLxrQC++5jxoQB4+sbwfgAJ+OztSwAv9ZLqLgCr8/PpGABo8trpAQBP8Qfq8P9L8C/q5//c7zvq6P+l71Lq6/+A73Hq8f9i74vq8/9T75zq+v9Q76zqAABT77rqBQBY78nqEABY79zqIgBT7/fqPQBM7xzrYABM70/rjwBa75PrywB27+jrDgGl71LsUgHu79jslQFb8H3t2AHd8DfuFwJn8QTvTwLs8d/vfAJi8s3wlgLE8uPxnAIU8yzzlwJa86T0jAKb8zf2fgLX88/3awIK9FD5UwIz9K36MgJM9N77BgJU9Nz8zwFH9J/9igEm9CT+QAH884H+9QDS87r+rgCw89T+bQCa89P+LgCJ86/+7/9683L+sf9s8yT+c/9e88z9Nv9R83D99/5E8xn9zv478+P8zv478+P8","z":"AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="}],"set":[{"name":"set_smallmotion_ordinary_overhead_front_greatpower","n":38,"c":15,"q":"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","h":"AAAG/jv86f8G/h391f8I/u39xv8Q/mz+uP8X/rL+r/8f/sj+sf8n/qb+vv8w/lb+0/87/uf96f9D/mn9AABR/ur8FgBg/n38KQBv/jT8OgCC/hj8PwCT/kb9PwCi/qb/NwC4/sAALQDH/nABHgDV/tUBDwDk/uYBBgD6/pQB+P8J/9IA8f8c/+b/6f8x/9n+4v9C/+T94P9V/4r94f9n/5395f92/7r96/+F/9798/+U//v9+v+j/wn++/+w/wz+AAC6/+n9AADG/579AADN/0T9AADb/+P8AADh/5L8AADh/5L8","z":"AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=="}],"dump":[{"name":"set_smallmotion_secondAttack_yingshan","n":44,"c":18,"q":"dH6U7dkB+fj4eDDWt/8G/w52jc6S/7cAe3LDxjH/2v9sdn3P3P7A/eV/EgUf/wcAdnCRyb7/M+Sld1fxTdWL+nNUHEFg2azEFU5NSvTT2Mp/cYvHf/2JEdF4ovW/J/QJyVHZQRQksT+wS7VLCS8RNHt1IDA8EF0Br3609QYMHwnifyP/8QTw/fx/tf9eADf+/3uIGOrre/7qeK7a0/As9Ix/5vdn/AP623/n/1P/Cvpmfi/t5wEH+at5Uti2/8T9e3acz7P/H/5wcs/GhP/w+6B3v9KS//v6y381Bof+q/xVcDDJUQOh5DR3F+ly1+v92V+9Mt7VpcrlXNw4O9jLyQFyBMfL+wILkndr7agpXgKeXyo16yhYNApdnD25Kc0udnZBLn8OHv+wflnzfQtjBtN/wv9BBOr6538fAKgAMftufEAUQOrc+0R40tkj8IPxR36E7Eb+ofiyfzj/Vv5091d+v+z8ASj5uXrg28H/3vsfd4fRDAAu+kZyOcdNAPv1Tnk42JEAx/ZufysIiv2J9zBwFclVCanlknU93Vnb8QLDbGQbjNM/1cRqlxmx3dvHG3Jmxlv5yABndAziDivr9nxuVR+iLVshIG94IfUjRCjld+8qGQy2+31+6e/uCkoCm3/8/xYDhvatfzwAyAD69uR7lhVK6cj4U3Yv1bzxae0NfO/hMQCA9gl/wvW9/jj0TH5o7BACW/nue7Dg5f9Y+fd3xtTIAO70MnIRydgBFO7heoLflgH88I1+GQsz/NXwYHDAytURe+eIcXTOJeFMCbp1nfpX1QfmHmz86tnhLsZRcajGwfYC8wNtItRtLHjnJnaj/g0xFAS/dRj0UiSHIKx5lCVDCfv2tX2T6pQK1fwgf3H/TgEl8Tt/y/+2AAnyU3mcIPnpRfWBc53Ow/fg6L95hNr5Aa/zuXmP2y4EI/FMflHsGgKh+Xd8e+NAACf3xnir2KABTPAkcw/OUQMX5/N6OeMpAi3ri33eDcj67uvfcefPXhmP6vhrncG95vkNOnVT3r/aF/XLW/vDrODrxYdw68nG9B3mRmP1yNYsbdmbb5zg6jCO6IBo9Mx4LmoaP3v1HmIHjvIbfLzj8wol+J1+5P6d/0ftvX6Q/5AAIe6/dbMsO+0D8xl2a9QP/QXpuXnF2toDH/MSefnZIgZ78Fx+nOwQAvv5mXyj5LIAjfWeeRvdPgLE7Nt0rtUxBK7hDnrp49ICxOWZfJYQfvm+6Gx0ldd7Hq7vzGU6t6TrmREpbyzI4uGmAVhCdqmU27zHt2+/z+7yidrkWOXANCyNzWhfq8gJLi7Sj0+MtGM+oxWafF0X9gbK7+x5Y9zgC5T1WX7O/SMApuswfuv+dQGl6kdynTVe8KzxW3t55cP+h+r+e3nj8wTv8i98j+UhBaTwhX6J7eQBbvo3fbnnaQBO9bZ6uOGBAvPrfnbC2xEFVOBEeSLk7gM+4th75RBh+gPlMXdk3SwbgPAGZ+C3jus8DDxsBsG35VwDLDmiovja/sgncjnWPvYd2cJa28T+LMjM8lnvw8osPswKSP2vTELnE7N9Hg9ICaPvtHf71f4NY/aKfU/+p/8Z53p9Iv9SAcbm/W8qOQnuK/ANfdDy4ftz6IF9zu3gAxfvbX0h7mcDFu7Jfj/vcwH4+l9+0O1B//b2M3xF5mkC/O5oeMLeFQa85D15ceV8BArhD3v9Djn9QuDOeDff7QsV6Nlxfc3D43j3vHKj0bLhvPNhUqS21+OAxZx4udxd/7Dnq21n30ouE94qbV3eOS5j3SdmFsRNLOYT4n1IB2AOYO/kdO/PshJM+CN8nv5//9XgW3x4/wABt+FMbrg6j+pj7gF9Gv7M99DlyX2F+eIBSukwfqL6LgA96z9/7fKv/4r7UH/F85D+PvsofmDsHAIs9wB82uQnBsDwbHu96wsD+uR4eogVGf3M4bt5mORfBNHjLXhf8vjcBelib+8P+tfz0ZVpPwcj53G8GH3m5Fv/8P/ldgH+oywr8Nt1WB27J00HinvCEjoO0BeMfUT4GBP48XxxK8nUFVX7JXyc/F8DNuG8fMAA1P9L47hsUD5w6k/xKX1P+Gb4fucqfrT/pgBu6p9+Wv4Z/2PtqX/X98j9Nvy9fwz4h/7YAGV/0fNuAaIB0H5K78IEBQBWfnH33ABX7Sh50CIe+13q7Hu27zMKXuaqdPwciN5/42w5WFXN7su1XDLmWr3rErjBfNjx+vI0FXp3YhlEJrT/RUYBWlkIOjmMQs5kWQJJKvh6MeLzEd/4SXFqx4US0v09e9XmUQsr61Z+ZgPv/dnrVG85PDPvE/fzexvmpPvV7V1/7f9KAE7zmn98/q3+J/bOf535/f8u/cV/ivls//UDoH8C+dEAuAaKfxj4nALrBqZ/xwHG/tT2K3rLJNz7p/amfNz44BIO60ZgBUmn8KvY4xkYY34OnbQWEFllXf6Es+R7yPrE6J8VAGmIP7sQSSDAGrFgzvAFTuISM2xr/rRBS30f56AFJfq2c8LJOAZw/L1lZbIWA18AqmQcsR4E7AKles4iMfY1+td9dOs8++T1/3+c/y0AJQDyf6b+fv4MA8Z/VvkLAzL+zX82+sIA8wPXf938ZwB5Bex/+P6AACwEmn9YCJn8kvs4e3Yiw/yc/nx69wGJHYjp7kGQYWAFHc7YE39mkhtGu+QFeWqvGQe+J3tn/7HeVwrKSzNWjO7kNekTIFmr2/9R3Qc+Z3rd3EIifj7qRwByAOt4C9a///8ARmd6tLf/tgOGacy3tv60BeR/3P4/+1T+0380BAv7pP4ifOjguv5LAjl7rN2W/3n7y3+7+XcDHv/qf3f8zwE9Avx/SgE7ADEB2X9aBT//H/04fw8ME/zd+dx6nyMg/Nj9j3MUDvIqleDFMmlmdxEdydgRKmYfIbK8dPCpZqtAT9ocdzEDRdFwAco97Fa70Y813h9KUh7HOEkC/o1WaKjcIj1/P/KWAOgBxnrk27b/ggLFbUG+QQHi/N5tW771/sv+n3/5+Ln+Ufm9f4H7h/5m+dx2nNBuAgX+u3VTzs8ByvjTf/L5yQIIAPZ/mf6RApgA4H/EBHoAHv0/f/wJGP989st+mQ7K/Ob2c3qnJLf7zPpubN4XvjPd2g4yzmZ8FEDKrgpbZAkno7v+3iNchlAb7gZ14ATAzMr5UzpIVbHEzy6BIS9O07oNQjnwBUSFlQcNqX/M9hcBz/+rfATjoQBuAAJy7saw/7L0E3Epxdz/W/Q4fwT4zABr9CJ/zfbwAGb093FMxo4FGvoicfXE+APw9sp/A/niAfQA9H/H/vgC2QDQf8cF+QBt/PZ+swuz/7j0ZX57ESH9UPaHeiIk4frK+eNpzhphN8ba8zl6Zh4PGdCt/dNhRixfunzUAFsGTWXv5XYZBtHRO/dlPhVWBsUFKAgZ2kkGtoBFhuZCR0uaqxHff476yf+X/jF+n+qR/+v+dnTLzCj+EPJKc3/Kn//d8CR//PaPAWP0oX6c8S4CWPQ1cdXEowZE+7RwIcSPBqv4sH9Y99EA3gHpf2n93wKuAuV/3gR9AUn/SH8mC8QAbPgWfscUQv0t+RJ7XCLI+cf7/mnSGFg6Z96rPfVmQww51SH6lGEqLym8JtFFVT5RNO4ieU0Hntf2+jM9f1eWxhApzBHOSAu2xkik4ABL3Z8TF+9/3v2s/Bv/P3+k8nv8Dv8JdtvPefwH9Qh1o82u/frzWX+C9TIBofitflXvswGO+Eh01MrCBfcA8HORyiYJO/6pfy733f/gAuB/3Pw1AWME638uBC0B9ABtf3cKtwE7+r19YBeX/XX7SHvvIYT6Iv7PaVYXMDwN4GA7xmjND57Xaf8UY/0wc7/l2sFcy0tW5pV5PgjZ2KH/HT75WLLMdCylCzFKwrogTR7pfE84qdgs3n8HAFT6DAGsfxv5GvriAOh38NMw+5X5BHek0Vb8ifh2f930sAB1/LZ+Uu4GAVn8RXa3z84EXAYAdnDPUgm/A79/H/k8/woE3H/0/SX+QQXpf5MEDwAk/y5/pAp3Apb2cH3iGNb9DvvLehAk2f3K/yto7BjwPGbdbTNuaikbFtcEC75kzzKTxBr3uHXHJRTgM3fYCYfSNgPKR3BY29kxLHkFPkx6w+5SLwSuRTDEEVm6f3//rPlUBaJ/RPtk+TQF1nk32SL6wf8XedLWM/u7/oZ/O/VZAOr9yH6P7p4AyP3Zde3OdAOlCKp1Ic4EBOwFz3+r+8P+RgXUf9b/d/0CBtV/zAWVACD9pX51C8UEOvIdfVQaVgD8+Q56bCbxAkb/emXuGsw+W9qKJ8RkmixDzB8W82BSNZLDXAm1bl0H38DFd3wNM9Z0CpBVlEzL2MAoZAtXQ4PGultmFNw0VuwTcZN/SQBv+BIHgn8m/Br46AbsefXZ4PcZAjl5jNfn+AkBsn9c90n/zv6/fjnumP+N/g92O8+J/gcIzHVQzrr8MwXMf6D9Sv5/Bst/ewHG/wgHuH/XBh8DLPwVftsLcAhy76N8ahuwBfD3VnlVJx8JePqkYocbyEFl2F8in1SCO+u8xhPTT4k/R7WZDd5OZf4gnGp6thD85LkTz2HfN3LPkCSKGmQy5skPZZsdnDYcD+Nuen9QADP2DwZsf6b88PXZBcN6qd129Nz/KXpF24/1w/7Sf/P5Jv2q/69+6e19/SL/r3e308/5tQdzd+vSR/jLBL5/Df/Y/bcHr3+4Ak8COAiVf3QH2gUA/Jp9tQv/C+/t4nuUG9kLYfQ5eIgmRA928YpgFBuBQ+XV1iRvRfZAo7KoCxg8s0KFpdQRmDZs9RqOr3ysEBzyIRM9atAu6dobJ3UhtzVh2PdneiEyOdUWGWtbf1b/EfSPBFF/GP3u82UEB3yk4zbyqv2Pe0HhZPOU/NJ/b/sZ+7wAzX4r71v7//9VeeHYQPhqCCl5HNjs9nAFqH8NAG/97wiRf64DoAJuCX9/wAd7B4X8VH1JC3wOm+0ee5IaGhDd71t2FCQ3E3floV/0GdhBytBuJ0JC7DqJrGsMKjpkO3efDxMYMkTuII1mfvQOfvu8DB1vmyr571IsdSMSQcTrYmY/I8Y4MxD1a0l/rADd8ukCRn+U/sPyvQL2exvjpvIh/np7t+DQ8wz9x39K/PH5SwIOf8bxCfqPAaB5hNng95EGaXnA2JP2lAOPf7sACP0jCnh/dQQ4AaEKe3/nB/YHf/1DfdUKEBAu7nB66BiOElXrhnSkIPkU89u2XxAYRz5ry3AqF0LnMI6nFBDdPA0x7ptxE9czl+c2j+N+DA6FADcJR3E4I14BDTDiJfpG1v2HY0olsjrrEfVpNX87Az/ydQE9fzUAI/IxAXV7d+Dk84L/6noQ3gP1bf64f/j8PfkABEl/4vQ0+WQDYnlU2FD4EQQZeYzXAfcYAXJ/IAGh/FMLW3/dBB7/yQuOf7EHNAfI/nh9GgpNEH7vFnqbFiITfufucyAdtxQv165hGhUVOfvHhTHfQeImHKbOFCQ/CSfTmRYVmDZ85IuR9X5KDU7/XwmvciQZqwugMTIpvEaaC7dhmiauP3Ad22MQf+oGRPIeATt/FgET8pkA5noh3ov0+gBPerrbnvXj/6V/v/2n+JAFb38Y+I74HQUzeYTXQPkLA+N4ttbu9xUAU39HATP8eww/f5cESv71DKt/egZzBk4A8n0bCHIPTPFietASpxHL5Hd0chl6EjjVN2YkEJ8xU8dcQBs+mh8Qqi4ZRT5iH6mXGRiNNjznfZEMfz0LlP6oCoBzhBT9Eo4v+CfSSUcS4V6JILhILiIsXrx+Sgw186MCSn8JAbfyswF7et/cC/QhAuB5d9oX9QQBjn/s/tf3rgaAf8H7wvdoBtF4cdah+ogFj3id1UT5mAIyfzkBu/uZDSl/pQNF/xwOwn8pBE0G2gF6fnMEQg4x8xx7OA2XDgXjbHVVFbMOJdSPbNkIWid9yXRVTzbxGMe1th0vPVAYVZbqGtM1fe2PkDh/ZwcUAPgLP3QwFNwZWSr8I8tQ0BNhWoQVUVR5H29Y2H0FFFj1nQVdf9r/BPQvBGx6SN1c8vwB2Hni2mnz2AByf+AArvZRB3N/6f+m9joHQnjF1Wv8LAsjeOrU/vpDCAx/NQEF+7EODX9lAtP+Tg/df/wAwQQzA/h+QP+XC7/0l3vYBhULXOEJdoMRnArt0t5w+wKwIFXNP2LaNjAUbsZnGzRDORmhmWgWEjsC/MGQU3+zAez//Qz3dVcaKxxOH0MkMVgyC6VUfxHgXnsSD1I5e9sgWPmsCFx/BvwH9uEGZHzF5HDzVgM9fFnj0fR4Adh+LAqE9fYISH9f/g31uwdae+bhZv4VEGJ72OBc/X0N7X63AYf7zQ/gfiQBBP2WENx/q/wpAmsEEn/d9zoI5PVGe5D/9Qi/3qh1og0WCCfQGHJ1/pghudArYRVHyRLQ2FoOa00bKdajbwnDQywYj5YQf8T5GP4ADv11/CngF1wLwiojXi71rEqXGAJm1/jzSOFyfjcz/0oKHH7X7Ur3mwiBfy35t/ojB9l/rfqo/R4C1XgRJh31pw7ZfPvoV/EjBwF/3f4NAdEPGn8y/cMA0Q7XfjUDh//eEMR+i/4w/6ARX3819cgC6gXgfZLrRwe799N41fRgB+/XbXKrBj4GYMeZdODw7xmR1CVwZDaoBXDjASa/T4AaP6cOHktKzRCgnZd9pe1H/4MQNXiiH6UdWgd9Ou5aHwCCRGYr02UVAUVAa2pCRkH+5wq+e1TiyvNzBrR/RABh/OMH9n8XAKr+mgKlb/k5qfJ7E5J3Ptej6z0DZH8X/9gAXQx+f2n9fQAJC45+bASqBcMRYn5b+pEE6RL3fZ3rcAVrCMN6w9z5Bkf7J3VD6QID1NFTbWX9KQOPvWt28N0cCZXeeH3+/pHtre58WHM1e+wXt8xQdTjY6Wix73l/398BVRUidv/7FiylFbZLmkM6KTFCxUKlUqooqTrOZyxKj/yzCc983uaA80YEun9OAGz8gwf4fzQAxP5CAi1siz+q8DIUGXjB2cXpnwFwfyf/9wDiC49/Uf2SADQKUX4SArkInxKqfcP1WgYgFY98fOTqA8YJ53eA02ECgvtKdUbkcP361I9t/fjqADO+/nVp1EwEt+hqdpTby+A5+KlssxB01ADPe2tHEpLYw8m4dqjVMf9CFjhw/OdgNRgTq17nI3Q8xzGNW1s1YzklKzpnFEu+/PUIE36j7Xv0RASZf3QAnPx/Ce5/8P8S/xEEOGq1QvfwnBQCeongrunlAkJ/RP88AakNbH8l/egAtwspfn7+DwmNEx59ivG9BRAWkXsP4BYBoAkmdi7Pmv0Y+rN2nuJA+p7anm/B9/H+6MH9dFDQPgUb7H9wPc6p3Ib+fnF++RDPXd+Ocg32mdUU2zB1BtC1+y0SSm6W4FE4zQedagQM6z47HmRr0B1rOcgZW2kkSA7+sAivfqXxGfaABYh//f6a/FQK4X+6/9r+YQVZan1Cb/KmFaJ77ecd6kAGHH/l/oIAAQ8/fz/9nACODf99pfzrCG8U9XwH7nMFZRS2er/cogAFCc50Csy7/Jf6cHaI4I35ntvAbnv3JfuWwJ9zlM3YA5vqu27py2bbQAiDdHPv29BZ7gR1CuxM1HTsXHQpzEf88gvrbcvbqzYtAXVuwgAVPTsV0HBlEq82HBIkbg5BywEPBDp9RObO+50EcX+M9gr9mgbOf0b6//1rA2Vsxj4b8/MWh3yC7jjqwglLf139B/78DEJ/uv0S/4AN4X3z+10IPxUTfUzsFwUHEj168drjACgI8nMNykT9WfsndjffUvq625Rt3/cF+Ne+bHIhzNwCrecfb27ONNw0Ed52u+2y1Er56HYq7dHUAvvRc+nJB/5GBotukNm7M8n8u3AC/Qc6SxFpc5cOQjP1Dj1zdDdJBV7/IHtD3aoBqAPSfv3utv1TAih/yPGr/NQA127nOSHzExj7fKj0WOrfDGV/ovoe+xEKRH8j/o/9TA3PfRj8gAf8FXp9r+2JBNEQVXoh24oAogd/cxfJCP2T+3p2St8o+5nctm2X+PH2H7+ocdnLswLV5OdvINKe3HQWg3je9JvWQPvkeNH1ONc5AXpz5Mjl/jcDN3Dh2QMwQvqEchgAPjYVEmZ02RGHLwoQ6HegK1MJC/y8eEfWOgeqAwR+pukn/koAb36N7K37fP/fcHs11PKvGCx9mfq26kMPT3+X+M74SghSf8b9+PyTDMV9wfxqBqYWAn5b8eMDlRDYetHczP9dB2Rz8chE/Eb7H3dE4K371t3Abob5U/fBwEpxdMzmAkriCXF01kDciRj3ePQCndd29TJ6LwQj2k0Aa3O6yN7+SAKYcvjbsStc+VJzLgjGMTsXinM7GpMrIxWpfAYYExBM/dJ3kNVZDdIGbH8u9MX9agFuf530Ev/CA5dydjFd8uUYI300ADnrFhE4f5z4M/crCFx/vf0D/TQMvH3+/BoFOBdnfr7zJwOpDy17wt1a/x8GI3OTyBT8vvk/d3vgkfsX3uduofrV99nAvnCDzN8CLuBvcmTattwRGX53QBH/2ffsPXiLFM7ZSvkvc0HIvf3aAYN0md2dJ5P4mXIPEYAt0x39cFAjHiiRG9R9IAwNFAwBhnnA3PEQQQmuf0753P7wBbx/lP0yAocHHXRaLrLxaRdDfT8D2euaECp/aPi19fsGdH/I/Fv8uQqufWr8ogOyF6d+e/NcAmkNNHuC3ZD/tgPlclnIBf1E98N2598Y+wHdmW1Z/G34a74ucBbMwQLj3jN0Mt6k3gAZQXQiHkfeUeNRccEkVtal6uxy1seg+40B53Wb3hAk3fdwcGMZuCnSJBhtrytUJVoidH3IDnkUlgKiejrh8hCBCtx/Lf4U/5IF03/3/ZsBIQZiddkucfERDpB+d/uc7oAGRX9r9+z1RwOff0j6c/uLBpt9VfskAhMYuH748V4BRgsgexPdnf+0AQVz4sjD/Xj1SnZB32D6Itx2bEj+AvlrvEFwIsxzAg7fvXUu4lngFhmzbxwpAePp2ppn/zBz1Drb7XIpyMf4TwI5d/Lf2yAh+HxtFiBOJpUrpmhLMvsi+CjbfLISwBS2AzJ76OOkEM8L3H9i/3H/0wXef9f91AA2Bc52QSyf8I8Io35Y9h3wwwCff/b4N/mBANJ/afq7/MQBhH0Q+sIAWBiVfk3wFwCmChZ78dzv/nABnXMkymP9k/VFdr/e1/mg3O5seP9/+Ru9KHEHzRUCwuCKdgXmouDxGS1shzC95uvWKWEeOKrVRNNPc2HJsfYiBHJ4ZeLWHgX592rTJJEjLDAKZd82CSGDLYp8yxSMFEgETXtQ5AcQggzOfxEAWv/9Btd/hv1hAMoFwnjHJhrwpgZffhTzVvAb//t/Vf4u/6MA838R/fH/DP5ufev4nf+BGFF+xu7K/lULIHsx3ef9sgKXdAXMYfxj9592UN4Q+jbenW7P/2f617+bcrLOTQJ+4/B26+kZ4AwbO2pXNaPpIdYEX5A8udiy0Qh0acuv9eYGnHkp5ugdUPr+aMMoNSHyMjZimzosH0kwaHzvFS8UMwQeezzjcw+eDLJ/RwA0/7gIwX/V/T0AlweyePMmP/AfB2l+f/NG8KL/+X9x/0UAbQL4f4z9fAAr/1x9/fee/ocY/n1o7ZH9hQwue6zdzPylBKt1OM4s+xD6HXfY3ZH6ZODEcL//evudwzZ0pdDIAvHmEXfd7TzfXBzIaGY5T+yD1h5eY0Ao3DvSz3TTzTX1PAqceoTqhR3m+yFndCwZH/Q0pV8DPmodPzJVfMQWzhO9A8t6j+H7DmgMjH9WACL/sgqdfxD+MgCwCRd4wSiO8OAHdX7980vwQwDqfx3/MwBzBPZ/N/1fADEBUX1h9/P9fxjEfX3sxPw8DS579N0Q/OkFTXaiz2D63vtmd3Ld1/rj4R5yqP8p/CjGLHXd0RYDS+kVd3XwvN47HZxnJTw47pfWD131Qk/eIdI0dV7P2fSDDC17Wu06Hf78z2XMLrYdRjbfXSdARByLM0Z8VxeQE2sDkHpz4K8OQAxtf1YAG/8FDIJ/Df4mAAQLrnftKcXwWAiFfqL0UPC2ANx/Mv8jANoF8X9N/UoAmAJRfWH38/1/GMR9fezE/DwNLnv03RD86QVNdqLPYPre+2Z3ct3X+uPhHnKo/yn8KMYsdd3RFgNL6RV3dfC83jsdnGclPDjul9YPXfVCT94h0jR1Xs/Z9IMMLXta7Tod/vzPZcwuth1GNt9dJ0BEHIszRnxXF5ATawOQenPgrw5ADG1/VgAb/wUMgn8N/iYABAuud+0pxfBYCIV+ovRQ8LYA3H8y/yMA2gXxf039SgCYAg==","h":"AAAG/jv86P8G/mn8w/8I/q/8lv8Q/gH9c/8X/hP9V/8f/uP8Pf8v/mX8Ff9D/nD7HP8//ib6Xf8k/q75u/8M/m398f8G/vX82P8G/sX8tv8K/pj8tP8M/nP8yP8G/lT83f8G/kb87v8G/kP8CQAG/kP8JwAG/kb8RQAG/lT8VQAK/mT8YwAN/n78cgAR/qf8gQAV/t/8kAAb/if9nwAf/qX9qwAh/hX8rwAl/ij4rwAl/qH3vQAp/u/3xgAr/rn4uQAo/tn5qAAh/vn6ngAe/tH7mwAf/l/8lAAe/r78hQAW/v/8eQAS/h39eQAU/hn9gwAZ/vz8lwAa/tL8nAAf/r78nAAf/r78","z":"AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAdgDcADIBeQGwAdcB7gH2Ae4B1wGwAXkBMgHcAHYAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=="}],"spike":[{"name":"spike_runnear_basicspike_farnet_positive","n":57,"c":22,"q":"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","h":"AADn/8v9AADn/4z9AADn/zD9AADn/7v8AADn/5P8AADn/5L8AADn/1L8AADn//T7AADn/3z7AADn/xz7AADn/7f6AADr/476AADu/wv8AADu/7H/AADu/6YAAADu/+v/AADu/zz/AADu/7X+AADu/1r+AADu/xr+AADu/+r9AADu/8z9AADu/9P9AADu/+D9AADu//r9AADu/yP+AADu/17+AADu/6f+AADu//n+AADu/07/AADu/6b/AADu/yj/AADu/yT7AADu/5r5AADu/0P5AADu/xr5AADu/wr5AADu//j4AADu//X4AADu/wT5AADu/yj5AADu/135AADu/535AADu//D5AADu/1n6AADu/9n6AADu/177AADu/9X7AADu/z78AADu/6H8AADu//b8AADu/z39AADu/2/9AADu/5X9AADu/679AADu/9H9AADu/9H9","z":"AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAfgDrAEoBmAHXAQYCJQI1AjUCJQIGAtcBmAFKAesAfgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA"}],"serve":[{"name":"powerJumpServe_lef_f","n":64,"c":35,"q":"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","h":"RQAs/8X/PgAs/8b/OQAr/8v/PAAt/7//RgAv/6P/UQAy/5n/UwAz/8L/UQAy/87/TQAy/6H/QQAt/1v/OAAs//H+KQAm/3H+HQAm/wP+HQAm/+H9JgAl//z9MgAm/y/+OgAs/3b+QQAs//L+SQAw/zr/UAAy/9n+XgA4/+T9WgA3/8D8PAAt/4P7DwAi/3z65/8k//j52v8m/0D60v8n/wf8w/8s/7v/t/8w/64Btf8y//oAuv8v/4kAxP8r/y8A2v8m/+7/AAAm/9D/KwAm/8b/PwAs/8X/GAAm/8b/FQAm/9D/IQAm/+f/MgAo/wUARQAs/yMATAAy/1P/TwAy/1X6RwAw/9n2QAAs/zz1OAAo/5v2MQAm/1X5LQAl/0X7KQAl/5b8JgAm/0/9JwAl/479KgAl/4f9LAAm/5D9LgAn/7n9MAAp//P9MQAr/zX+MgAs/3f+MwAs/7P+NQAs/+r+NgAs/xz/NwAs/03/OAAs/37/OAAs/6D/OAAs/6D/","z":"AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABmALwAAwE6AWEBeQGBAXkBYQE6AQMBvABmAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="}],"block":[{"name":"block_palmpress_middle_situjump_onetouch","n":40,"c":14,"q":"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","h":"JgDh/tf8JgDh/mT8JgDh/qL7JgDh/pv6JgDh/vP5JgDh/rv5JQDh/sL5IwDh/vb5IADh/nj6HwDh/mD7HwDh/ij+JgDh/ioCJgDh/ioCJgDh/ioCJgDh/ioCJgDh/ioCJQDh/ioCIgDh/ioCIADh/ioCIADh/ioCIwDh/ioCJQDh/isCJQDh/i0CKQDj/gcCMQDm/pwBMgDn/iMBOgDn/qv9PwDn/or7PwDn/uH6PQDn/vf6OgDn/oP7NgDn/lf8MQDm/iL9LgDk/qb9LQDi/ur9LADh/gn+KQDh/hn+JgDh/hr+JgDh/g7+JgDh/gn+","z":"AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAbgDMABsBWQGIAagBtwG3AagBiAFZARsBzABuAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="}],"cheer":[{"name":"move_celebrate1","n":55,"c":null,"q":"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","h":"ff/6/8v/df8RAK3/bf8nAJD/bv8+AG7/ev9ZAEP/lv95ABX/u/+RAOr+4/+MAMz+EABnAND+MwA6AAr/RQANAFX/VQD4/3//aQDu/5v/dADx/6r/fAADAKf/ggAYAJf/ggAwAHr/eABKAFP/ZABoAB3/SgCFAOH+LACWALj+CAB7AL3+6f9LAO3+z/8iADz/tP///27/nP/u/43/h//1/6L/ev///6z/cf8RAKn/a/8oAJz/b/9EAID/gv9kAFH/o/+CABX/yP+UAOD+8v+CAMf+HwBYANj+OwArACP/SgAFAGb/XQDz/5P/bgDu/7n/dwD0/8v/fgAKAML/gwAgAK7/gAA5AI3/cwBTAGL/XABzACz/QACMAPb+HwCPAND+/f9pAMz+3/8/AAP/yP8TAFX/q//5/3r/l//0/53/hP/4/7//ff/6/8v/","z":"AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="},{"name":"move_celebrate2","n":38,"c":null,"q":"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","h":"PwDu/1r+MADp/6X9HgAEAIf9CABLADv+9v94AA3/5/+QANj/3v+JAFwA0v9UAFwAyv8YAKX/w//z/4D+yP/h/5/90v/4/3H95v82ABP+9f9rAOX+BACLALX/EwCWAFUAIQBkAGsALQAjANj/PAD6/7/+NQDk/879JgDu/1r9DwAyAPD9+/9uAMr+7P+JAJT/4v+QADwA1P9rAHoAzf8qAAEAxf/9/+T+xf/m/+X9zf/r/2j94f8gAMv98P9eAKL+//+BAG//DgCUACMAHQB4AHMAJgAyAC8ANQAMAC3/PwDu/1r+","z":"AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=="},{"name":"match_victory_dongfeng","n":67,"c":null,"q":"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","h":"4QDVAev/nACxAtP/TQCdA7X/AACNBJf/t/9yBXr/dv89Bl//RP/XBkT/H/8+By//Av+AByH/6f6uBxP/0v7MBwX/v/7aB/f+sf7dB+j+qf7aB9r+pv7SB8v+qf7KB73+tf7FB6/+y/7HB6H+Uv/DB+/+YACvB37/zgCyB7L/0wDBB7f/zgDQB7L/zgDdB7P/zADnB7X/yQDyB7X/xAD8B7X/vwAHCLT/ugARCLH/tgAbCK3/swAiCKb/rgAgCIn/pwASCFH/oAAHCDL/nQADCDT/lgD9BzL/kAD3By//jwD3By//kAD1By//kADyBy//kADvBy//kADrBy//kADoBy//kADlBy//kADhBy//kADeBy//kADaBy//kADXBy//kADUBy//kADRBy//kADNBy//kADLBy//mgCtBzT/twBTB0P/1AD6BlH/8gChBl7/DAFEBmz/IQHiBXr/LwF4BYj/MwEEBZf/LwGGBKX/IwEABLX/EwF2A8T/AQHpAtP/8ABdAuL/4QDVAev/4QDVAev/","z":"AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="}],"idle":[{"name":"currency_ready_1","n":28,"c":null,"q":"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","h":"lv/U/An+/v8j/TT+iQCJ/YL+BAHh/dj+bAEf/iP/uQE+/lv/8wFO/on/JQJY/rD/SgJc/s7/VQJX/uH/PgJL/uT/EQI3/t//1gEd/tb/kAH9/cr/PwHW/cD/2QCj/bD/ZQBm/Zn/8v8p/Xv/j//z/FP/T//M/Cf/Lv+x/PH+Jf+j/LT+LP+g/IH+Of+i/Ff+TP+n/DL+aP+z/Bf+iv/M/An+lv/U/An+","z":"AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="}]}};
})(this);

// ---- m3d_ball.js
/* The game's volleyball (tools/models3d/game/ball_pack.py, generated): mesh and texture of assets/Bundle/model/ball/ball.ab. */
(function (root) {
'use strict';
const HFH = root.HFH = root.HFH || {};
HFH.M3D_BALL = {"n":1602,"r":0.105,"pos":"Ff4J/x4MAAAAAE8ME/4AACgMNfwJ/6sLMvwAALQLAAAJ/0UM7QEAACgMbvoJ/+4KavoAAPcK6wEJ/x4MzgMAALQLyvgJ/+0JxPgAAPUJywMJ/6sLlgUAAPcKU/cJ/60ITPcAALQIkgUJ/+4KPAcAAPUJE/YJ/zYHC/YAADwHNgcJ/+0JtAgAALQIEvUJ/5IFCfUAAJYFrQgJ/60I9QkAADwHVfQJ/8sDTPQAAM4D7QkJ/zYH9woAAJYF4vMJ/+sB2PMAAO0B7goJ/5IFtAsAAM4Du/MJ/wAAsfMAAAAAqwsJ/8sDKAwAAO0B4vMJ/xX+2PMAABP+HgwJ/+sBTwwAAAAAVfQJ/zX8TPQAADL8RQwJ/wAAKAwAABP+EvUJ/276CfUAAGr6HgwJ/xX+tAsAADL8E/YJ/8r4C/YAAMT4qwsJ/zX89woAAGr6U/cJ/1P3TPcAAEz37goJ/2769QkAAMT4yvgJ/xP2xPgAAAv27QkJ/8r4tAgAAEz3bvoJ/xL1avoAAAn1rQgJ/1P3PAcAAAv2NfwJ/1X0MvwAAEz0NgcJ/xP2lgUAAAn1Ff4J/+LzE/4AANjzkgUJ/xL1zgMAAEz0AAAJ/7vzAAAAALHzywMJ/1X07QEAANjz6wEJ/+LzmAgT/mj3JQcT/iv2hQUT/iv1wgMT/nH05wET/v/zAAAT/tjz1QkT/tv4Gf4T/v/z1QoT/nv6PvwT/nH0jwsT/j78e/oT/iv1AQwT/hn+2/gT/iv2KAwT/gAAaPcT/mj3AQwT/ucBK/YT/tv4jwsT/sIDK/UT/nv61QoT/oUFcfQT/j781QkT/iUH//MT/hn+mAgT/pgI2PMT/gAAJQcT/tUJ//MT/ucBhQUT/tUKcfQT/sIDwgMT/o8LK/UT/oUF5wET/gEMK/YT/iUHAAAT/igMaPcT/pgIGf4T/gEM2/gT/tUJPvwT/o8Le/oT/tUKAAAh/fcLIf4h/dILTfwh/WILkfoh/aoK9/gh/a4Jivch/XYI3wEh/dILUvYh/QkHswMh/WILVvUh/W8FbwUh/aoKnvQh/bMDCQch/a4JLvQh/d8Bdggh/XYICfQh/QAArgkh/QkHLvQh/SH+qgoh/W8FnvQh/U38Ygsh/bMDVvUh/ZH60gsh/d8BUvYh/ff49wsh/QAAivch/Yr30gsh/SH+9/gh/VL2Ygsh/U38kfoh/Vb1qgoh/ZH6Tfwh/Z70rgkh/ff4If4h/S70dggh/Yr3AAAh/Qn0CQch/VL23wEh/S70bwUh/Vb1swMh/Z70eAky/B/5Rwgy/Ln34QYy/Ij2UAUy/JL1ngMy/N701QEy/HH0bgoy/LD6AAAy/Ez0Igsy/GL8K/4y/HH0jwsy/Cv+Yvwy/N70tAsy/AAAsPoy/JL1jwsy/NUBH/ky/Ij2Igsy/J4Dufcy/Ln3bgoy/FAFiPYy/B/5eAky/OEGkvUy/LD6Rwgy/EcI3vQy/GL84QYy/HgJcfQy/Cv+UAUy/G4KTPQy/AAAngMy/CILcfQy/NUB1QEy/I8L3vQy/J4DAAAy/LQLkvUy/FAFK/4y/I8LiPYy/OEGYvwy/CILufcy/EcIsPoy/G4KH/ky/HgJOf5K+zsLffxK+9AK1/pK+yEKUflK+zMJ9vdK+woIzfZK+68GAABK+18L3/VK+ykFxwFK+zsLMPVK+4MDgwNK+9AKxfRK+8cBKQVK+yEKofRK+wAArwZK+zMJxfRK+zn+CghK+woIMPVK+338MwlK+68G3/VK+9f6IQpK+ykFzfZK+1H50ApK+4MD9vdK+/b3OwtK+8cBUflK+832XwtK+wAA1/pK+9/1OwtK+zn+ffxK+zD10ApK+338Of5K+8X0IQpK+9f6AABK+6H0MwlK+1H5xwFK+8X0CghK+/b3gwNK+zD1rwZK+832KQVK+9/1xQlq+gb73whq+o75wQdq+j/4cgZq+iH3+gRq+jv2YwNq+pL1bgpq+p38twFq+iv11Qpq+kn+AABq+gn19wpq+gAASf5q+iv11Qpq+rcBnfxq+pL1bgpq+mMDBvtq+jv2xQlq+voEjvlq+iH33whq+nIGP/hq+j/4wQdq+sEHIfdq+o75cgZq+t8IO/Zq+gb7+gRq+sUJkvVq+p38YwNq+m4KK/Vq+kn+twFq+tUKCfVq+gAAAABq+vcKK/Vq+rcBSf5q+tUKkvVq+mMDnfxq+m4KO/Zq+voEBvtq+sUJIfdq+nIGjvlq+t8IP/hq+sEHwvyS+fsJPPuS+VkJ1fmS+X0IlfiS+WsHg/eS+SsGp/aS+cQEXP6S+V0KBfaS+T4DAACS+X4Ko/WS+aQBpAGS+V0KgvWS+QAAPgOS+fsJo/WS+Vz+xASS+VkJBfaS+cL8KwaS+X0Ip/aS+Tz7aweS+WsHg/eS+dX5fQiS+SsGlfiS+ZX4WQmS+cQE1fmS+YP3+wmS+T4DPPuS+af2XQqS+aQBwvyS+QX2fgqS+QAAXP6S+aP1XQqS+Vz+AACS+YL1+wmS+cL8pAGS+aP1WQmS+Tz7PgOS+QX2fQiS+dX5xASS+af2aweS+ZX4KwaS+YP3eAnE+Oz83wjE+Hv7DgjE+Cb6CgfE+Pb42gXE+PL3hQTE+CH31QnE+HH+FAPE+Ij29QnE+AAAjwHE+Cv21QnE+I8BAADE+Av2eAnE+BQDcf7E+Cv23wjE+IUE7PzE+Ij2DgjE+NoFe/vE+CH3CgfE+AoHJvrE+PL32gXE+A4I9vjE+Pb4hQTE+N8I8vfE+Cb6FAPE+HgJIffE+Hv7jwHE+NUJiPbE+Oz8AADE+PUJK/bE+HH+cf7E+NUJC/bE+AAA7PzE+HgJK/bE+I8Be/vE+N8IiPbE+BQDJvrE+A4IIffE+IUE9vjE+AoH8vfE+NoFwPsC+FcIgPoC+JIHYvkC+J4GbvgC+IAFqfcC+EAEGvcC+OQCHP0C+OYIwvYC+HcBif4C+D4JpPYC+AAAAAAC+FwJwvYC+In+dwEC+D4JGvcC+Bz95AIC+OYIqfcC+MD7QAQC+FcIbvgC+ID6gAUC+JIHYvkC+GL5ngYC+J4GgPoC+G74kgcC+IAFwPsC+Kn3VwgC+EAEHP0C+Br35ggC+OQCif4C+ML2PgkC+HcBAAAC+KT2XAkC+AAAdwEC+ML2PgkC+In+5AIC+Br35ggC+Bz9QAQC+Kn3VwgC+MD7gAUC+G74kgcC+ID6ngYC+GL5mAhM96T+RwhM91D9wQdM9w38CgdM9+P6JwZM99n5HQVM9/b4tAhM9wAA8wNM9z/4mAhM91wBsAJM97n3RwhM97ACXAFM92j3wQdM9/MDAABM90z3CgdM9x0FpP5M92j3JwZM9ycGUP1M97n3HQVM9woHDfxM9z/48wNM98EH4/pM9/b4sAJM90cI2flM99n5XAFM95gI9vhM9+P6AABM97QIP/hM9w38pP5M95gIufdM91D9UP1M90cIaPdM96T+DfxM98EHTPdM9wAA4/pM9woHaPdM91wB2flM9ycGufdM97AC9vhM9x0FP/hM9/MDTfuk9ncGWfqk9qcFifmk9rME4fik9qEDZvik9ngCG/ik9kABX/yk9h8HAvik9gAAiP2k9poHG/ik9sD+wP6k9uUHZvik9oj9AACk9v4H4fik9l/8QAGk9uUHifmk9k37eAKk9poHWfqk9ln6oQOk9h8HTfuk9on5swSk9ncGX/yk9uH4pwWk9qcFiP2k9mb4dwak9rMEwP6k9hv4Hwek9qEDAACk9gL4mgek9ngCQAGk9hv45Qek9kABeAKk9mb4/gek9gAAoQOk9uH45Qek9sD+swSk9on5mgek9oj9pwWk9ln6Hwek9l/8dwak9k37PAcL9gAAJQcL9t7+4QYL9sT9cgYL9rf82gUL9sD7HQUL9uP6JQcL9iIBQAQL9ib64QYL9jwCSQML9o75cgYL9kkDPAIL9h/52gUL9kAEIgEL9tv4HQUL9h0FAAAL9sT4QAQL9toF3v4L9tv4SQML9nIGxP0L9h/5PAIL9uEGt/wL9o75IgEL9iUHwPsL9ib6AAAL9jwH4/oL9uP63v4L9iUHJvoL9sD7xP0L9uEGjvkL9rf8t/wL9nIGH/kL9sT9wPsL9toF2/gL9t7+4/oL9h0FxPgL9gAAJvoL9kAE2/gL9iIBjvkL9kkDH/kL9jwCdPuC9YwEzPqC9cgDRfqC9esC4vmC9f0BpvmC9QIBkvmC9QAAOPyC9TQFpvmC9f7+Ff2C9bsF4vmC9QP+A/6C9R4GRfqC9RX9/v6C9VoGzPqC9Tj8AACC9W4GdPuC9XT7AgGC9VoGOPyC9cz6/QGC9R4GFf2C9UX66wKC9bsFA/6C9eL5yAOC9TQF/v6C9ab5jASC9YwEAACC9ZL5NAWC9cgDAgGC9ab5uwWC9esC/QGC9eL5HgaC9f0B6wKC9UX6WgaC9QIByAOC9cz6bgaC9QAAjASC9XT7WgaC9f7+NAWC9Tj8HgaC9QP+uwWC9RX9hQUJ9eAAlgUJ9QAAhQUJ9SD/UAUJ9Ub++gQJ9Xf9hQQJ9bf8UAUJ9boB8wMJ9Q38+gQJ9YkCSQMJ9Xv7hQQJ9UkDiQIJ9Qb78wMJ9fMDugEJ9bD6SQMJ9YUE4AAJ9Xv6iQIJ9foEAAAJ9Wr6ugEJ9VAFIP8J9Xv64AAJ9YUFRv4J9bD6AAAJ9ZYFd/0J9Qb7IP8J9YUFt/wJ9Xv7Rv4J9VAFDfwJ9Q38d/0J9foEe/sJ9bf8t/wJ9YUEBvsJ9Xf9DfwJ9fMDsPoJ9Ub+e/sJ9UkDe/oJ9SD/BvsJ9YkCavoJ9QAAsPoJ9boBe/oJ9eAAMfyh9MUCzvuh9CMChfuh9HUBWfuh9L0ASvuh9AAAWfuh9EP/q/yh9FUDhfuh9Iv+O/2h9M8Dzvuh9N393f2h9DIEMfyh9Dv9i/6h9HsEq/yh9Kv8Q/+h9KcEO/2h9DH8AACh9LYE3f2h9M77vQCh9KcEi/6h9IX7dQGh9HsEQ/+h9Fn7IwKh9DIEAACh9Er7xQKh9M8DvQCh9Fn7VQOh9FUDdQGh9IX7zwOh9MUCIwKh9M77MgSh9CMCxQKh9DH8ewSh9HUBVQOh9Kv8pwSh9L0AzwOh9Dv9tgSh9AAAMgSh9N39pwSh9EP/ewSh9Iv+ngNM9C0BwgNM9JgAzgNM9AAAwgNM9Gj/ngNM9NP+YwNM9Eb+YwNM9LoBFANM9MT9FANM9DwCsAJM9FD9sAJM9LACPAJM9Oz8PAJM9BQDugFM9J38ugFM9GMDLQFM9GL8LQFM9J4DmABM9D78mABM9MIDAABM9DL8AABM9M4DaP9M9D78aP9M9MID0/5M9GL80/5M9J4DRv5M9J38Rv5M9GMDxP1M9Oz8xP1M9BQDUP1M9FD9UP1M9LAC7PxM9MT97PxM9DwCnfxM9Eb+nfxM9LoBYvxM9NP+YvxM9C0BPvxM9Gj/PvxM9JgAMvxM9AAAcf0J9E4BRf0J9OMAKv0J9HMAIf0J9AAAKv0J9I3/Rf0J9B3/rf0J9LABcf0J9LL++P0J9AgCrf0J9FD+UP4J9FMC+P0J9Pj9sv4J9I8CUP4J9K39Hf8J9LsCsv4J9HH9jf8J9NYCHf8J9EX9AAAJ9N8Cjf8J9Cr9cwAJ9NYCAAAJ9CH94wAJ9LsCcwAJ9Cr9TgEJ9I8C4wAJ9EX9sAEJ9FMCTgEJ9HH9CAIJ9AgCsAEJ9K39UwIJ9LABCAIJ9Pj9jwIJ9E4BUwIJ9FD+uwIJ9OMAjwIJ9LL+1gIJ9HMAuwIJ9B3/3wIJ9AAA1gIJ9I3/twHY8+AA1QHY85gA5wHY800A7QHY8wAA5wHY87P/1QHY82j/jwHY8yIBtwHY8yD/XAHY81wBjwHY897+IgHY848BXAHY86T+4ADY87cBIgHY83H+mADY89UB4ADY80n+TQDY8+cBmADY8yv+AADY8+0BTQDY8xn+s//Y8+cBAADY8xP+aP/Y89UBs//Y8xn+IP/Y87cBaP/Y8yv+3v7Y848BIP/Y80n+pP7Y81wB3v7Y83H+cf7Y8yIBpP7Y86T+Sf7Y8+AAcf7Y897+K/7Y85gASf7Y8yD/Gf7Y800AK/7Y82j/E/7Y8wAAGf7Y87P/Ff+780wADP+78ycAAACx8wAAJP+783AACf+78wAAOP+785EADP+789n/Uf+7868AFf+787T/b/+788gAJP+785D/kP+789wAOP+782//tP+78+sAUf+781H/2f+78/QAb/+78zj/AAC78/cAkP+78yT/JwC78/QAtP+78xX/TAC78+sA2f+78wz/cAC789wAAAC78wn/kQC788gAJwC78wz/rwC7868ATAC78xX/yAC785EAcAC78yT/3AC783AAkQC78zj/6wC780wArwC781H/9AC78ycAyAC782//9wC78wAA3AC785D/9AC789n/6wC787T/AAD3AEUME/4AACgMAAAAAE8MFf73AB4MMvwAALQL6wH3AB4M7QEAACgMNfz3AKsLavoAAPcKywP3AKsLzgMAALQLbvr3AO4KxPgAAPUJkgX3AO4KlgUAAPcKyvj3AO0JTPcAALQINgf3AO0JPAcAAPUJU/f3AK0IC/YAADwHrQj3AK0ItAgAALQIE/b3ADYHCfUAAJYF7Qn3ADYH9QkAADwHEvX3AJIFTPQAAM4D7gr3AJIF9woAAJYFVfT3AMsD2PMAAO0Bqwv3AMsDtAsAAM4D4vP3AOsBsfMAAAAAHgz3AOsBKAwAAO0Bu/P3AAAA2PMAABP+RQz3AAAATwwAAAAA4vP3ABX+TPQAADL8Hgz3ABX+KAwAABP+VfT3ADX8CfUAAGr6qwv3ADX8tAsAADL8EvX3AG76C/YAAMT47gr3AG769woAAGr6E/b3AMr4TPcAAEz37Qn3AMr49QkAAMT4U/f3AFP3xPgAAAv2rQj3AFP3tAgAAEz3yvj3ABP2avoAAAn1Ngf3ABP2PAcAAAv2bvr3ABL1MvwAAEz0kgX3ABL1lgUAAAn1Nfz3AFX0E/4AANjzywP3AFX0zgMAAEz0Ff73AOLzAAAAALHz6wH3AOLz7QEAANjzAAD3ALvzhQXtASv1wgPtAXH05wHtAf/zAADtAdjzGf7tAf/zPvztAXH0JQftASv2e/rtASv1mAjtAWj32/jtASv21QntAdv4aPftAWj31QrtAXv6K/btAdv4jwvtAT78K/XtAXv6AQztARn+cfTtAT78KAztAQAA//PtARn+AQztAecB2PPtAQAAjwvtAcID//PtAecB1QrtAYUFcfTtAcID1QntASUHK/XtAYUFmAjtAZgIK/btASUHJQftAdUJaPftAZgIhQXtAdUK2/jtAdUJwgPtAY8Le/rtAdUK5wHtAQEMPvztAY8LAADtASgMGf7tAQEMbwXfAqoKswPfAmIL3wHfAtILAADfAvcLIf7fAtILTfzfAmILCQffAq4JkfrfAqoKdgjfAnYI9/jfAq4JrgnfAgkHivffAnYIqgrfAm8FUvbfAgkHYgvfArMDVvXfAm8F0gvfAt8BnvTfArMD9wvfAgAALvTfAt8B0gvfAiH+CfTfAgAAYgvfAk38LvTfAiH+qgrfApH6nvTfAk38rgnfAvf4VvXfApH6dgjfAor3UvbfAvf4CQffAlL2ivffAor3bwXfAlb19/jfAlL2swPfAp70kfrfAlb13wHfAi70TfzfAp70AADfAgn0If7fAi70ngPOA9701QHOA3H0AADOA0z0K/7OA3H0YvzOA970sPrOA5L1UAXOA5L1H/nOA4j24QbOA4j2uffOA7n3RwjOA7n3iPbOAx/5eAnOAx/5kvXOA7D6bgrOA7D63vTOA2L8IgvOA2L8cfTOAyv+jwvOAyv+TPTOAwAAtAvOAwAAcfTOA9UBjwvOA9UB3vTOA54DIgvOA54DkvXOA1AFbgrOA1AFiPbOA+EGeAnOA+EGuffOA0cIRwjOA0cIH/nOA3gJ4QbOA3gJsPrOA24KUAXOA24KYvzOAyILngPOAyILK/7OA48L1QHOA48LAADOA7QLrwa2BDMJKQW2BCEKgwO2BNAKxwG2BDsLAAC2BF8LOf62BDsLCgi2BAoIffy2BNAKMwm2BK8G1/q2BCEKIQq2BCkFUfm2BDMJ0Aq2BIMD9ve2BAoIOwu2BMcBzfa2BK8GXwu2BAAA3/W2BCkFOwu2BDn+MPW2BIMD0Aq2BH38xfS2BMcBIQq2BNf6ofS2BAAAMwm2BFH5xfS2BDn+Cgi2BPb3MPW2BH38rwa2BM323/W2BNf6KQW2BN/1zfa2BFH5gwO2BDD19ve2BPb3xwG2BMX0Ufm2BM32AAC2BKH01/q2BN/1Of62BMX0ffy2BDD1twGWBSv1AACWBQn1Sf6WBSv1nfyWBZL1BvuWBTv2jvmWBSH3YwOWBZL1P/iWBT/4+gSWBTv2IfeWBY75cgaWBSH3O/aWBQb7wQeWBT/4kvWWBZ383wiWBY75K/WWBUn+xQmWBQb7CfWWBQAAbgqWBZ38K/WWBbcB1QqWBUn+kvWWBWMD9wqWBQAAO/aWBfoE1QqWBbcBIfeWBXIGbgqWBWMDP/iWBcEHxQmWBfoEjvmWBd8I3wiWBXIGBvuWBcUJwQeWBcEHnfyWBW4KcgaWBd8ISf6WBdUK+gSWBcUJAACWBfcKYwOWBW4KtwGWBdUKawduBmsHKwZuBn0IxARuBlkJPgNuBvsJpAFuBl0KAABuBn4KfQhuBisGXP5uBl0KWQluBsQEwvxuBvsJ+wluBj4DPPtuBlkJXQpuBqQB1fluBn0IfgpuBgAAlfhuBmsHXQpuBlz+g/duBisG+wluBsL8p/ZuBsQEWQluBjz7BfZuBj4DfQhuBtX5o/VuBqQBawduBpX4gvVuBgAAKwZuBoP3o/VuBlz+xARuBqf2BfZuBsL8PgNuBgX2p/ZuBjz7pAFuBqP1g/duBtX5AABuBoL1lfhuBpX4XP5uBqP11fluBoP3wvxuBgX2PPtuBqf2AAA8Bwv2cf48Byv27Pw8B4j2e/s8ByH3Jvo8B/L39vg8B/b4jwE8Byv28vc8Byb6FAM8B4j2Ifc8B3v7hQQ8ByH3iPY8B+z82gU8B/L3K/Y8B3H+Cgc8B/b4C/Y8BwAADgg8Byb6K/Y8B48B3wg8B3v7iPY8BxQDeAk8B+z8Ifc8B4UE1Qk8B3H+8vc8B9oF9Qk8BwAA9vg8BwoH1Qk8B48BJvo8Bw4IeAk8BxQDe/s8B98I3wg8B4UE7Pw8B3gJDgg8B9oFcf48B9UJCgc8BwoHAAA8B/UJ2gU8Bw4IjwE8B9UJhQQ8B98IFAM8B3gJkgf+B4AFngb+B54GgAX+B5IHQAT+B1cI5AL+B+YIdwH+Bz4JVwj+B0AEAAD+B1wJ5gj+B+QCif7+Bz4JPgn+B3cBHP3+B+YIXAn+BwAAwPv+B1cIPgn+B4n+gPr+B5IH5gj+Bxz9Yvn+B54GVwj+B8D7bvj+B4AFkgf+B4D6qff+B0AEngb+B2L5Gvf+B+QCgAX+B274wvb+B3cBQAT+B6n3pPb+BwAA5AL+Bxr3wvb+B4n+dwH+B8L2Gvf+Bxz9AAD+B6T2qff+B8D7if7+B8L2bvj+B4D6HP3+Bxr3Yvn+B2L5wPv+B6n3gPr+B274pP60CGj3UP20CLn3Dfy0CD/44/q0CPb42fm0CNn59vi0COP6AAC0CEz3P/i0CA38XAG0CGj3ufe0CFD9sAK0CLn3aPe0CKT+8wO0CD/4TPe0CAAAHQW0CPb4aPe0CFwBJwa0CNn5ufe0CLACCge0COP6P/i0CPMDwQe0CA389vi0CB0FRwi0CFD92fm0CCcGmAi0CKT+4/q0CAoHtAi0CAAADfy0CMEHmAi0CFwBUP20CEcIRwi0CLACpP60CJgIwQe0CPMDAAC0CLQICge0CB0FXAG0CJgIJwa0CCcGsAK0CEcIHQW0CAoH8wO0CMEHHwdcCaEDdwZcCbMEpwVcCacFswRcCXcGoQNcCR8HeAJcCZoHmgdcCXgCQAFcCeUH5QdcCUABAABcCf4H/gdcCQAAwP5cCeUH5QdcCcD+iP1cCZoHmgdcCYj9X/xcCR8HHwdcCV/8TftcCXcGdwZcCU37WfpcCacFpwVcCVn6iflcCbMEswRcCYn54fhcCaEDoQNcCeH4ZvhcCXgCeAJcCWb4G/hcCUABQAFcCRv4AvhcCQAAAABcCQL4G/hcCcD+wP5cCRv4ZvhcCYj9iP1cCWb44fhcCV/8X/xcCeH4iflcCU37TftcCYn5WfpcCVn6xP31CR/5t/z1CY75wPv1CSb64/r1CeP6Jvr1CcD7jvn1Cbf83v71Cdv4H/n1CcT9AAD1CcT42/j1Cd7+IgH1Cdv4xPj1CQAAPAL1CR/52/j1CSIBSQP1CY75H/n1CTwCQAT1CSb6jvn1CUkDHQX1CeP6Jvr1CUAE2gX1CcD74/r1CR0Fcgb1Cbf8wPv1CdoF4Qb1CcT9t/z1CXIGJQf1Cd7+xP31CeEGPAf1CQAA3v71CSUHJQf1CSIBAAD1CTwH4Qb1CTwCIgH1CSUHcgb1CUkDPAL1CeEG2gX1CUAESQP1CXIGHQX1CR0FQAT1CdoFHgZ+Cv0BuwV+CusCNAV+CsgDjAR+CowEyAN+CjQF6wJ+CrsFWgZ+CgIB/QF+Ch4GbgZ+CgAAAgF+CloGWgZ+Cv7+AAB+Cm4GHgZ+CgP+/v5+CloGuwV+ChX9A/5+Ch4GNAV+Cjj8Ff1+CrsFjAR+CnT7OPx+CjQFyAN+Csz6dPt+CowE6wJ+CkX6zPp+CsgD/QF+CuL5Rfp+CusCAgF+Cqb54vl+Cv0BAAB+CpL5pvl+CgIB/v5+Cqb5kvl+CgAAA/5+CuL5pvl+Cv7+Ff1+CkX64vl+CgP+OPx+Csz6Rfp+ChX9dPt+CnT7zPp+Cjj8d/33Cgb7t/z3Cnv7Dfz3Cg38e/v3Crf8Bvv3Cnf9sPr3Ckb+Rv73CrD6e/r3CiD/IP/3Cnv6avr3CgAAAAD3Cmr6e/r3CuAA4AD3Cnv6sPr3CroBugH3CrD6Bvv3CokCiQL3Cgb7e/v3CkkDSQP3Cnv7Dfz3CvMD8wP3Cg38t/z3CoUEhQT3Crf8d/33CvoE+gT3Cnf9Rv73ClAFUAX3Ckb+IP/3CoUFhQX3CiD/AAD3CpYFlgX3CgAA4AD3CoUFhQX3CuAAugH3ClAFUAX3CroBiQL3CvoE+gT3CokCSQP3CoUEhQT3CkkD8wP3CvMDpwRfC70AewRfC3UBMgRfCyMCzwNfC8UCVQNfC1UDxQJfC88DtgRfCwAAIwJfCzIEpwRfC0P/dQFfC3sEewRfC4v+vQBfC6cEMgRfC939AABfC7YEzwNfCzv9Q/9fC6cEVQNfC6v8i/5fC3sExQJfCzH83f1fCzIEIwJfC877O/1fC88DdQFfC4X7q/xfC1UDvQBfC1n7MfxfC8UCAABfC0r7zvtfCyMCQ/9fC1n7hftfC3UBi/5fC4X7WftfC70A3f1fC877SvtfCwAAO/1fCzH8WftfC0P/q/xfC6v8hftfC4v+MfxfCzv9zvtfC939xP20C+z8UP20C1D97Py0C8T9nfy0C0b+Yvy0C9P+Pvy0C2j/Rv60C538Mvy0CwAA0/60C2L8Pvy0C5gAaP+0Cz78Yvy0Cy0BAAC0CzL8nfy0C7oBmAC0Cz787Py0CzwCLQG0C2L8UP20C7ACugG0C538xP20CxQDPAK0C+z8Rv60C2MDsAK0C1D90/60C54DFAO0C8T9aP+0C8IDYwO0C0b+AAC0C84DngO0C9P+mAC0C8IDwgO0C2j/LQG0C54DzgO0CwAAugG0C2MDwgO0C5gAPAK0CxQDngO0Cy0BsAK0C7ACYwO0C7oBFAO0CzwC3wL3CwAA1gL3C3MAuwL3C+MAjwL3C04BUwL3C7ABCAL3CwgC1gL3C43/sAH3C1MCuwL3Cx3/TgH3C48CjwL3C7L+4wD3C7sCUwL3C1D+cwD3C9YCCAL3C/j9AAD3C98CsAH3C639jf/3C9YCTgH3C3H9Hf/3C7sC4wD3C0X9sv73C48CcwD3Cyr9UP73C1MCAAD3CyH9+P33CwgCjf/3Cyr9rf33C7ABHf/3C0X9cf33C04Bsv73C3H9Rf33C+MAUP73C639Kv33C3MA+P33C/j9If33CwAArf33C1D+Kv33C43/cf33C7L+Rf33Cx3/pP4oDKT+cf4oDN7+Sf4oDCD/K/4oDGj/Gf4oDLP/E/4oDAAA3v4oDHH+Gf4oDE0AIP8oDEn+K/4oDJgAaP8oDCv+Sf4oDOAAs/8oDBn+cf4oDCIBAAAoDBP+pP4oDFwBTQAoDBn+3v4oDI8BmAAoDCv+IP8oDLcB4AAoDEn+aP8oDNUBIgEoDHH+s/8oDOcBXAEoDKT+AAAoDO0BjwEoDN7+TQAoDOcBtwEoDCD/mAAoDNUB1QEoDGj/4AAoDLcB5wEoDLP/IgEoDI8B7QEoDAAAXAEoDFwB5wEoDE0AjwEoDCIB1QEoDJgAtwEoDOAA9ABFDNn/9wBFDAAAAABPDAAA6wBFDLT/9ABFDCcA3ABFDJD/6wBFDEwAyABFDG//3ABFDHAArwBFDFH/yABFDJEAkQBFDDj/rwBFDK8AcABFDCT/kQBFDMgATABFDBX/cABFDNwAJwBFDAz/TABFDOsAAABFDAn/JwBFDPQA2f9FDAz/AABFDPcAtP9FDBX/2f9FDPQAkP9FDCT/tP9FDOsAb/9FDDj/kP9FDNwAUf9FDFH/b/9FDMgAOP9FDG//Uf9FDK8AJP9FDJD/OP9FDJEAFf9FDLT/JP9FDHAADP9FDNn/Ff9FDEwACf9FDAAADP9FDCcA","nrm":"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","uv":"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fBqAdFB8ACGMFGBsIHXgGfgPYGMAbeAT2gzAWQBkQA9GC8BPYFogDEYLoEVwUKAK2gzAO1BGoAr4DyAyYDwgDIwUICnIMkAPfBoAIcgp4BOgIeAZoEaADkA94A9ANOASyCsgFyAkwBxoHYAjIFCADtQXICuAWeAPhBOgM4Bi4BKYEKA88GogFxwPAEagcsAcHA+AT2B5gCOYEOBY8H4gK4gT4GE/g6Az1BdAah+GoDxoHQByn4cARiAkwHifh4BPyCtAfh+G4FhANI+CP4PgYUg9f4XwfkBqoEb/hmB5AHIgUP+GoHLAeIBZf4UAa0B+gGKPgoB2gG8wcMB1AGkAexBhIH+gWM+B0E8/g7B7YGjwRj+DwH9gYCg+z4F/ggBYsDUgf9+DIE/ILQB734NARpAm4HV/goA9SCCAb8B/ADUQG2BosHsgLQQXYGCAduAlRBQAWDBwoB/gEiBPAGlgGuASQEYQYWAWRBSAPaBYoBMEFwA10E9AEgwbIC3wRkASSCDgJSA+oBOQJqAfsDVgFsAtYBqAT+AVMEfgFQA/QBcYN8AZsC+gHfgogCLAV0AXGCNgKKBfwBk4HgAvEGeAHXQagDbAbYAi5BdgPqBzYCiYFqBGgHgAL5gW4E5QfIA25BcgV+B+YD54GgBfH4CARjweYGYfgOBOICMgbeB+IFcAKQBzUHwAX7gv4HeQeGBmIDege7BzIG0IP0B+0G0Ac0BHgH8QZ+B3kE+Af7BfoHvAV0B+YGsgcCBlwHRAXkB44FagekBP4HuQR+B74HDAaug/oHpwdYBkiDhAePB4gF2oMcB0UHtAVmArQHCAfKBO6CXAaoB84EZgIYBkUHtAP9wdoF3geOA3eBtAVmB1ADFAGqBO0HDAKkAa4EZga0AldBtAPyBlwCDYHeA3QF4gHVghADHgVsAa6CXAKkBPoBlgK0AlgEegGaAxwCDYP8AagDhAHQBWYB7wTkAdwEdAHbBAYB7oOYAggDPgI9BcgCC4LQAoMGPAI6goIC0AaQAoeCTgMhBuAC04IUA5UHLgMgAfIECQdUA54B0gR8B3AEDgHWBO4HggRwAfYFXgeEBOOCFAXMB3YFV4JKBikHUgXLAoYGhQcoBiwC1gbSBuYGiQM6BxEGlgbfA54HRAY6BxwEAgd+Bc4HTQR0B4EFYgdwBPQHhgYYBugFuAcTBVoHOwTqB0IEigdJBBoHOwZqBqUDugcWBrAGZwNaBuQG+gYBgwwGpAcsBacCsAZkB0gFSQJ8BgUHUATpAk4FpQdWBHgCKAVEB04EB4IQBOMHKgOnghgEcwb8A0gCLgQFBrYC+IJKA6sGbAKognwDRQYeAmaCtgL3Bb4CMQMMAqMFXgIWg14CagTsAgSDvgIxBI4CCQQeAhEFogJ1BUYCVgTmAkUEhgJGBCYCWgPEAncF/gKUA3ACpQZIAtYDKALaBowDEgLsAxMGygNpAqoDbgbgA82CcAPMBwwEH4JcBBsHGgRwglwEfAccBNCCXATdBwoFMAJsBT8G5gWeAngFkwbMBemCrgXqBooGMoLsBjYGQAaHAyAGiAX4BrUDeAayBaQG6wPEBuYFQgcHBCIHBwTgBxYEgAccBYAGuQU6BsIE6AbbBIgG1AQ6BsED4Aa6BdgGgoOYBoEGJAZcA0QGXwZWBh4DBgYTBp4FygLQBdoGsAWCgrIFhQbeBScCngUjBuYE2YKIBNMG4ASJgoAEhQbYBCcCmgQqBrYD0gK2A9IGmAOJgtgDjgZQA00DAgNABiIDCwNEAwkF0ALSA5AC2wWIAqAD6AKoBTwCgwQ8AoEE7gJ6BI4CfAWwAwYFfALbBSQCzQTYAr4EiAKwBEQCzAX+AyWD/ALTBjYDb4OgAwIGZAOgA34DJgaKA+gDNgNuBpYEOgMGA6oGpASGAuwD6gaiBN4CxgQ+BpAFIYLEBIYGjAViAsQE0gZiBb4CwgUkBjIF9oLsBWwF+AYqgwIFvQW4BlkDMgX3BXoGcIN6BiwFJAaQg7gGXgTQBqaD/AZ/BIAGoQREBp8FHAZaBNgGZASYBm8ETAZcBAgGTYPIBiEFZgZFA54F/wWYBiODbgXIBd4F+oM0BZkGDAXKgxYFUgY0BZUDBAUSBlYFWgL+BMcGYgUaAvoEggZ+BMSDBARCBngEigMSBAcGYgRKAzQDwgZQBAMDagOCBjIDxIOYA1kGCgONA8ADNwXYA1sEAAMeBZADPgRKAvAFYAMTBJAC/gUaAvkE0ALzBbIDgQWAA2sFRANBBRADNATYAycEmAMuBd4DqwRQAzIGAAPhBCQDTgYWBBoD4ANhBjAEWQO0A4oGPASNg44DqgY6BMmDYAPhBjYFDgNGBB4GEAVLgzIEUgYGBXIDPgSPBdgFogM6BMMFtAXbgzYFAgWIBf6DQAVMBUQGGoNoBXEFFgYug4gFpQTQBjmDtAXYBJAGOwPoBfwEVgYiBCQGEQTYBfwEmAX5BGAF9wQwBegECAXOA9oFpAUABfkDtAWGBTAF6gOaBVUFaAXCA4wFLwWIBaIDegT0BbQFiYNmBMMF2gVZg2IEmgXqBSGDfgRbBfgE8YOMBCMGBgTJg54D8wYABJgDtAPaBf4EXQPeA6oF7AQnBAADkgXcA/YEOANzBbID2ARoA24FjgOrBJ4DVAVuA4AE3gNVBTgDcwUIA2kFhgP6BWgD1wVOA7AFKgOnBP4DmwTGA5MFqgQQBKYDlwWwBEUEfgOUBcoEawRMA6sFxgSVBC4DuwXABMEECAPUBcwE4oPoA/cFtgUZA8oEEwWsBTWDsgRKBYAFaAOsBGsFbgVxA6YEmAVIBZEDogTBBSwFqAOsBOcE+gW1g7YFHATABcmDzAUxBKAFwwPgBWYEegWyBA4FfARMBaUEKAWVBKgFgwSEBYEEaAVyBEoFZgQkBV0EDAU4BMgFiQPwBSoE5AWJA+AFCwUIBX4D0ATqBSgFaIPeBLcFRAVYg9oEnwVcBT4D2AR0BXAFKQPmBFMFgAUIg/gEPgWOBN0EDAQUBZwEtgQiBAMFmgSSBE4D7gWIBHEEbgPTBYYEUgSEA9MFeAQ0BK4DzwVaBBcEzgPGBUIECgTkA9oFLgPrBQ4D1AVEBFQFMARCBSwELQUOBBYE8gQdBNoEAAVcBGMExgQIBVQEiQSmBAwFXgSfBIoEDAVYBLYEcgQYBVIE3wReBBAFWgTqBE4EJAVCBQcEMARFBTgFGAQkBFIFKgUsBBwEbQUKBTQEFASGBPYFQAQeBJ0E3gVABBgEswTCBVQEEgTZBKIFXAQcBOAEngVIBCIFBwR2BUgEOAUfBFoFOgRKBSwEmAUcBIIFHAR6BQ4EYAUCBGQE+ARWBO4EqgUQBFYE3wS6BRoERgTABNgFFwREBLEE4gUXBEIEoAT6BQoEQgSeBPAFDwRCBIsFBAT3BFIEdQUWBOIEZARtBRYE3gRoBFIFJgTMBHwERQUkBLsEhgRFBSIErASQBEIFIgSdBKwEPQUQBI8EvAQ1BRIEcATQBEoFBARgBOQETgT2BFAE/ARJBOYElQTuBIYEvASsBO4EkAToBI0E6ASqBNIEjQTgBLME3AR8BOgEuwTIBHkE4ATDBMYEdQToBMoEtARwBOAE0gS0BHoE1gTZBKYEcwTaBNEEqAR7BM4E2QScBHMEwgTiBJIEiwSyBOwEiASCBLIE5wSOBIkEogTjBIYEkQSuBNAEjgSZBJoE3wR4BKIElgTfBHAEvASABNAEiAS3BIgEwwSABM","idx":"AAABAAIAAgADAAAAAwACAAQAAQAAAAUABQAGAAEABAAHAAMABwAEAAgABgAFAAkACQAKAAYACAALAAcACwAIAAwACgAJAA0ADQAOAAoADAAPAAsADwAMABAADgANABEAEQASAA4AEAATAA8AEwAQABQAEgARABUAFQAWABIAFAAXABMAFwAUABgAFgAVABkAGQAaABYAGAAbABcAGwAYABwAGgAZAB0AHQAeABoAHAAfABsAHwAcACAAHgAdACEAIQAiAB4AIAAjAB8AIwAgACQAIgAhACUAJQAmACIAJAAnACMAJwAkACgAJgAlACkAKQAqACYAKAArACcAKwAoACwAKgApAC0ALQAuACoALAAvACsALwAsADAALgAtADEAMQAyAC4AMAAzAC8AMwAwADQAMgAxADUANQA2ADIANAA3ADMANwA0ADgANgA1ADkAOQA6ADYAOAA7ADcAOwA4ADwAOgA5AD0APQA+ADoAPAA/ADsAPwA8AEAAPgA9AEEAQQBCAD4AQABDAD8AQwBAAEQAQgBBAEUARQBGAEIARABHAEMARwBEAEgARgBFAEkASQBKAEYASABLAEcASwBIAEwASgBJAE0ATQBOAEoATwBMAE4ATABPAEsATgBNAE8AUABFAEEAUQBJAEUARQBQAFEAUgBNAEkASQBRAFIAUwBPAE0ATQBSAFMAVABLAE8ATwBTAFQAVQBHAEsASwBUAFUAQQBWAFAAVgBBAD0ARwBVAFcAVwBDAEcAPQBYAFYAWAA9ADkAQwBXAFkAWQA/AEMAOQBaAFgAWgA5ADUAPwBZAFsAWwA7AD8ANQBcAFoAXAA1ADEAOwBbAF0AXQA3ADsAMQBeAFwAXgAxAC0ANwBdAF8AXwAzADcALQBgAF4AYAAtACkAMwBfAGEAYQAvADMAKQBiAGAAYgApACUALwBhAGMAYwArAC8AJQBkAGIAZAAlACEAKwBjAGUAZQAnACsAIQBmAGQAZgAhAB0AJwBlAGcAZwAjACcAHQBoAGYAaAAdABkAIwBnAGkAaQAfACMAGQBqAGgAagAZABUAHwBpAGsAawAbAB8AFQBsAGoAbAAVABEAGwBrAG0AbQAXABsAEQBuAGwAbgARAA0AFwBtAG8AbwATABcADQBwAG4AcAANAAkAEwBvAHEAcQAPABMACQByAHAAcgAJAAUADwBxAHMAcwALAA8ABQB0AHIAdAAFAAAACwBzAHUAdQAHAAsAAAB2AHQAdgAAAAMAdwADAAcABwB1AHcAAwB3AHYAeABwAHIAeQByAHQAcgB5AHgAegB0AHYAdAB6AHkAewB2AHcAdgB7AHoAfAB3AHUAdwB8AHsAfQB1AHMAdQB9AHwAcAB4AH4AfgBuAHAAcwB/AH0AfwBzAHEAbgB+AIAAgABsAG4AcQCBAH8AgQBxAG8AbACAAIIAggBqAGwAbwCDAIEAgwBvAG0AagCCAIQAhABoAGoAbQCFAIMAhQBtAGsAaACEAIYAhgBmAGgAawCHAIUAhwBrAGkAZgCGAIgAiABkAGYAaQCJAIcAiQBpAGcAZACIAIoAigBiAGQAZwCLAIkAiwBnAGUAYgCKAIwAjABgAGIAZQCNAIsAjQBlAGMAYACMAI4AjgBeAGAAYwCPAI0AjwBjAGEAXgCOAJAAkABcAF4AYQCRAI8AkQBhAF8AXACQAJIAkgBaAFwAXwCTAJEAkwBfAF0AWgCSAJQAlABYAFoAXQCVAJMAlQBdAFsAWACUAJYAlgBWAFgAWwCXAJUAlwBbAFkAVgCWAJgAmABQAFYAWQCZAJcAmQBZAFcAUACYAJoAmgBRAFAAVwCbAJkAmwBXAFUAUQCaAJwAnABSAFEAVQCdAJsAnQBVAFQAUgCcAJ4AngBTAFIAnwBUAFMAVACfAJ0AUwCeAJ8AoACaAJgAoQCcAJoAmgCgAKEAogCeAJwAnAChAKIAowCfAJ4AngCiAKMApACdAJ8AnwCjAKQApQCbAJ0AnQCkAKUAmACmAKAApgCYAJYAmwClAKcApwCZAJsAlgCoAKYAqACWAJQAmQCnAKkAqQCXAJkAlACqAKgAqgCUAJIAlwCpAKsAqwCVAJcAkgCsAKoArACSAJAAlQCrAK0ArQCTAJUAkACuAKwArgCQAI4AkwCtAK8ArwCRAJMAjgCwAK4AsACOAIwAkQCvALEAsQCPAJEAjACyALAAsgCMAIoAjwCxALMAswCNAI8AigC0ALIAtACKAIgAjQCzALUAtQCLAI0AiAC2ALQAtgCIAIYAiwC1ALcAtwCJAIsAhgC4ALYAuACGAIQAiQC3ALkAuQCHAIkAhAC6ALgAugCEAIIAhwC5ALsAuwCFAIcAggC8ALoAvACCAIAAhQC7AL0AvQCDAIUAgAC+ALwAvgCAAH4AgwC9AL8AvwCBAIMAfgDAAL4AwAB+AHgAgQC/AMEAwQB/AIEAeADCAMAAwgB4AHkAfwDBAMMAwwB9AH8AeQDEAMIAxAB5AHoAfQDDAMUAxQB8AH0AegDGAMQAxgB6AHsAxwB7AHwAfADFAMcAewDHAMYAyADAAMIAyQDCAMQAwgDJAMgAygDEAMYAxADKAMkAywDGAMcAxgDLAMoAzADHAMUAxwDMAMsAzQDFAMMAxQDNAMwAwADIAM4AzgC+AMAAwwDPAM0AzwDDAMEAvgDOANAA0AC8AL4AwQDRAM8A0QDBAL8AvADQANIA0gC6ALwAvwDTANEA0wC/AL0AugDSANQA1AC4ALoAvQDVANMA1QC9ALsAuADUANYA1gC2ALgAuwDXANUA1wC7ALkAtgDWANgA2AC0ALYAuQDZANcA2QC5ALcAtADYANoA2gCyALQAtwDbANkA2wC3ALUAsgDaANwA3ACwALIAtQDdANsA3QC1ALMAsADcAN4A3gCuALAAswDfAN0A3wCzALEArgDeAOAA4ACsAK4AsQDhAN8A4QCxAK8ArADgAOIA4gCqAKwArwDjAOEA4wCvAK0AqgDiAOQA5ACoAKoArQDlAOMA5QCtAKsAqADkAOYA5gCmAKgAqwDnAOUA5wCrAKkApgDmAOgA6ACgAKYAqQDpAOcA6QCpAKcAoADoAOoA6gChAKAApwDrAOkA6wCnAKUAoQDqAOwA7ACiAKEApQDtAOsA7QClAKQAogDsAO4A7gCjAKIA7wCkAKMApADvAO0AowDuAO8A8ADqAOgA8QDsAOoA6gDwAPEA8gDuAOwA7ADxAPIA8wDvAO4A7gDyAPMA9ADtAO8A7wDzAPQA9QDrAO0A7QD0APUA6AD2APAA9gDoAOYA6wD1APcA9wDpAOsA5gD4APYA+ADmAOQA6QD3APkA+QDnAOkA5AD6APgA+gDkAOIA5wD5APsA+wDlAOcA4gD8APoA/ADiAOAA5QD7AP0A/QDjAOUA4AD+APwA/gDgAN4A4wD9AP8A/wDhAOMA3gAAAf4AAAHeANwA4QD/AAEBAQHfAOEA3AACAQABAgHcANoA3wABAQMBAwHdAN8A2gAEAQIBBAHaANgA3QADAQUBBQHbAN0A2AAGAQQBBgHYANYA2wAFAQcBBwHZANsA1gAIAQYBCAHWANQA2QAHAQkBCQHXANkA1AAKAQgBCgHUANIA1wAJAQsBCwHVANcA0gAMAQoBDAHSANAA1QALAQ0BDQHTANUA0AAOAQwBDgHQAM4A0wANAQ8BDwHRANMAzgAQAQ4BEAHOAMgA0QAPAREBEQHPANEAyAASARABEgHIAMkAzwARARMBEwHNAM8AyQAUARIBFAHJAMoAzQATARUBFQHMAM0AygAWARQBFgHKAMsAFwHLAMwAzAAVARcBywAXARYBGAEQARIBGQESARQBEgEZARgBGgEUARYBFAEaARkBGwEWARcBFgEbARoBHAEXARUBFwEcARsBHQEVARMBFQEdARwBEAEYAR4BHgEOARABEwEfAR0BHwETAREBDgEeASABIAEMAQ4BEQEhAR8BIQERAQ8BDAEgASIBIgEKAQwBDwEjASEBIwEPAQ0BCgEiASQBJAEIAQoBDQElASMBJQENAQsBCAEkASYBJgEGAQgBCwEnASUBJwELAQkBBgEmASgBKAEEAQYBCQEpAScBKQEJAQcBBAEoASoBKgECAQQBBwErASkBKwEHAQUBAgEqASwBLAEAAQIBBQEtASsBLQEFAQMBAAEsAS4BLgH+AAABAwEvAS0BLwEDAQEB/gAuATABMAH8AP4AAQExAS8BMQEBAf8A/AAwATIBMgH6APwA/wAzATEBMwH/AP0A+gAyATQBNAH4APoA/QA1ATMBNQH9APsA+AA0ATYBNgH2APgA+wA3ATUBNwH7APkA9gA2ATgBOAHwAPYA+QA5ATcBOQH5APcA8AA4AToBOgHxAPAA9wA7ATkBOwH3APUA8QA6ATwBPAHyAPEA9QA9ATsBPQH1APQA8gA8AT4BPgHzAPIAPwH0APMA9AA/AT0B8wA+AT8BQAE6ATgBQQE8AToBOgFAAUEBQgE+ATwBPAFBAUIBQwE/AT4BPgFCAUMBRAE9AT8BPwFDAUQBRQE7AT0BPQFEAUUBOAFGAUABRgE4ATYBOwFFAUcBRwE5ATsBNgFIAUYBSAE2ATQBOQFHAUkBSQE3ATkBNAFKAUgBSgE0ATIBNwFJAUsBSwE1ATcBMgFMAUoBTAEyATABNQFLAU0BTQEzATUBMAFOAUwBTgEwAS4BMwFNAU8BTwExATMBLgFQAU4BUAEuASwBMQFPAVEBUQEvATEBLAFSAVABUgEsASoBLwFRAVMBUwEtAS8BKgFUAVIBVAEqASgBLQFTAVUBVQErAS0BKAFWAVQBVgEoASYBKwFVAVcBVwEpASsBJgFYAVYBWAEmASQBKQFXAVkBWQEnASkBJAFaAVgBWgEkASIBJwFZAVsBWwElAScBIgFcAVoBXAEiASABJQFbAV0BXQEjASUBIAFeAVwBXgEgAR4BIwFdAV8BXwEhASMBHgFgAV4BYAEeARgBIQFfAWEBYQEfASEBGAFiAWABYgEYARkBHwFhAWMBYwEdAR8BGQFkAWIBZAEZARoBHQFjAWUBZQEcAR0BGgFmAWQBZgEaARsBZwEbARwBHAFlAWcBGwFnAWYBaAFgAWIBaQFiAWQBYgFpAWgBagFkAWYBZAFqAWkBawFmAWcBZgFrAWoBbAFnAWUBZwFsAWsBbQFlAWMBZQFtAWwBYAFoAW4BbgFeAWABYwFvAW0BbwFjAWEBXgFuAXABcAFcAV4BYQFxAW8BcQFhAV8BXAFwAXIBcgFaAVwBXwFzAXEBcwFfAV0BWgFyAXQBdAFYAVoBXQF1AXMBdQFdAVsBWAF0AXYBdgFWAVgBWwF3AXUBdwFbAVkBVgF2AXgBeAFUAVYBWQF5AXcBeQFZAVcBVAF4AXoBegFSAVQBVwF7AXkBewFXAVUBUgF6AXwBfAFQAVIBVQF9AXsBfQFVAVMBUAF8AX4BfgFOAVABUwF/AX0BfwFTAVEBTgF+AYABgAFMAU4BUQGBAX8BgQFRAU8BTAGAAYIBggFKAUwBTwGDAYEBgwFPAU0BSgGCAYQBhAFIAUoBTQGFAYMBhQFNAUsBSAGEAYYBhgFGAUgBSwGHAYUBhwFLAUkBRgGGAYgBiAFAAUYBSQGJAYcBiQFJAUcBQAGIAYoBigFBAUABRwGLAYkBiwFHAUUBQQGKAYwBjAFCAUEBRQGNAYsBjQFFAUQBQgGMAY4BjgFDAUIBjwFEAUMBRAGPAY0BQwGOAY8BkAGKAYgBkQGMAYoBigGQAZEBkgGOAYwBjAGRAZIBkwGPAY4BjgGSAZMBlAGNAY8BjwGTAZQBlQGLAY0BjQGUAZUBiAGWAZABlgGIAYYBiwGVAZcBlwGJAYsBhgGYAZYBmAGGAYQBiQGXAZkBmQGHAYkBhAGaAZgBmgGEAYIBhwGZAZsBmwGFAYcBggGcAZoBnAGCAYABhQGbAZ0BnQGDAYUBgAGeAZwBngGAAX4BgwGdAZ8BnwGBAYMBfgGgAZ4BoAF+AXwBgQGfAaEBoQF/AYEBfAGiAaABogF8AXoBfwGhAaMBowF9AX8BegGkAaIBpAF6AXgBfQGjAaUBpQF7AX0BeAGmAaQBpgF4AXYBewGlAacBpwF5AXsBdgGoAaYBqAF2AXQBeQGnAakBqQF3AXkBdAGqAagBqgF0AXIBdwGpAasBqwF1AXcBcgGsAaoBrAFyAXABdQGrAa0BrQFzAXUBcAGuAawBrgFwAW4BcwGtAa8BrwFxAXMBbgGwAa4BsAFuAWgBcQGvAbEBsQFvAXEBaAGyAbABsgFoAWkBbwGxAbMBswFtAW8BaQG0AbIBtAFpAWoBbQGzAbUBtQFsAW0BagG2AbQBtgFqAWsBtwFrAWwBbAG1AbcBawG3AbYBuAGwAbIBuQGyAbQBsgG5AbgBugG0AbYBtAG6AbkBuwG2AbcBtgG7AboBvAG3AbUBtwG8AbsBvQG1AbMBtQG9AbwBsAG4Ab4BvgGuAbABswG/Ab0BvwGzAbEBrgG+AcABwAGsAa4BsQHBAb8BwQGxAa8BrAHAAcIBwgGqAawBrwHDAcEBwwGvAa0BqgHCAcQBxAGoAaoBrQHFAcMBxQGtAasBqAHEAcYBxgGmAagBqwHHAcUBxwGrAakBpgHGAcgByAGkAaYBqQHJAccByQGpAacBpAHIAcoBygGiAaQBpwHLAckBywGnAaUBogHKAcwBzAGgAaIBpQHNAcsBzQGlAaMBoAHMAc4BzgGeAaABowHPAc0BzwGjAaEBngHOAdAB0AGcAZ4BoQHRAc8B0QGhAZ8BnAHQAdIB0gGaAZwBnwHTAdEB0wGfAZ0BmgHSAdQB1AGYAZoBnQHVAdMB1QGdAZsBmAHUAdYB1gGWAZgBmwHXAdUB1wGbAZkBlgHWAdgB2AGQAZYBmQHZAdcB2QGZAZcBkAHYAdoB2gGRAZABlwHbAdkB2wGXAZUBkQHaAdwB3AGSAZEBlQHdAdsB3QGVAZQBkgHcAd4B3gGTAZIB3wGUAZMBlAHfAd0BkwHeAd8B4AHaAdgB4QHcAdoB2gHgAeEB4gHeAdwB3AHhAeIB4wHfAd4B3gHiAeMB5AHdAd8B3wHjAeQB5QHbAd0B3QHkAeUB2AHmAeAB5gHYAdYB2wHlAecB5wHZAdsB1gHoAeYB6AHWAdQB2QHnAekB6QHXAdkB1AHqAegB6gHUAdIB1wHpAesB6wHVAdcB0gHsAeoB7AHSAdAB1QHrAe0B7QHTAdUB0AHuAewB7gHQAc4B0wHtAe8B7wHRAdMBzgHwAe4B8AHOAcwB0QHvAfEB8QHPAdEBzAHyAfAB8gHMAcoBzwHxAfMB8wHNAc8BygH0AfIB9AHKAcgBzQHzAfUB9QHLAc0ByAH2AfQB9gHIAcYBywH1AfcB9wHJAcsBxgH4AfYB+AHGAcQByQH3AfkB+QHHAckBxAH6AfgB+gHEAcIBxwH5AfsB+wHFAccBwgH8AfoB/AHCAcABxQH7Af0B/QHDAcUBwAH+AfwB/gHAAb4BwwH9Af8B/wHBAcMBvgEAAv4BAAK+AbgBwQH/AQECAQK/AcEBuAECAgACAgK4AbkBvwEBAgMCAwK9Ab8BuQEEAgICBAK5AboBvQEDAgUCBQK8Ab0BugEGAgQCBgK6AbsBBwK7AbwBvAEFAgcCuwEHAgYCCAIAAgICCQICAgQCAgIJAggCCgIEAgYCBAIKAgkCCwIGAgcCBgILAgoCDAIHAgUCBwIMAgsCDQIFAgMCBQINAgwCAAIIAg4CDgL+AQACAwIPAg0CDwIDAgEC/gEOAhACEAL8Af4BAQIRAg8CEQIBAv8B/AEQAhICEgL6AfwB/wETAhECEwL/Af0B+gESAhQCFAL4AfoB/QEVAhMCFQL9AfsB+AEUAhYCFgL2AfgB+wEXAhUCFwL7AfkB9gEWAhgCGAL0AfYB+QEZAhcCGQL5AfcB9AEYAhoCGgLyAfQB9wEbAhkCGwL3AfUB8gEaAhwCHALwAfIB9QEdAhsCHQL1AfMB8AEcAh4CHgLuAfAB8wEfAh0CHwLzAfEB7gEeAiACIALsAe4B8QEhAh8CIQLxAe8B7AEgAiICIgLqAewB7wEjAiECIwLvAe0B6gEiAiQCJALoAeoB7QElAiMCJQLtAesB6AEkAiYCJgLmAegB6wEnAiUCJwLrAekB5gEmAigCKALgAeYB6QEpAicCKQLpAecB4AEoAioCKgLhAeAB5wErAikCKwLnAeUB4QEqAiwCLALiAeEB5QEtAisCLQLlAeQB4gEsAi4CLgLjAeIBLwLkAeMB5AEvAi0C4wEuAi8CMAIqAigCMQIsAioCKgIwAjECMgIuAiwCLAIxAjICMwIvAi4CLgIyAjMCNAItAi8CLwIzAjQCNQIrAi0CLQI0AjUCKAI2AjACNgIoAiYCKwI1AjcCNwIpAisCJgI4AjYCOAImAiQCKQI3AjkCOQInAikCJAI6AjgCOgIkAiICJwI5AjsCOwIlAicCIgI8AjoCPAIiAiACJQI7Aj0CPQIjAiUCIAI+AjwCPgIgAh4CIwI9Aj8CPwIhAiMCHgJAAj4CQAIeAhwCIQI/AkECQQIfAiECHAJCAkACQgIcAhoCHwJBAkMCQwIdAh8CGgJEAkICRAIaAhgCHQJDAkUCRQIbAh0CGAJGAkQCRgIYAhYCGwJFAkcCRwIZAhsCFgJIAkYCSAIWAhQCGQJHAkkCSQIXAhkCFAJKAkgCSgIUAhICFwJJAksCSwIVAhcCEgJMAkoCTAISAhACFQJLAk0CTQITAhUCEAJOAkwCTgIQAg4CEwJNAk8CTwIRAhMCDgJQAk4CUAIOAggCEQJPAlECUQIPAhECCAJSAlACUgIIAgkCDwJRAlMCUwINAg8CCQJUAlICVAIJAgoCDQJTAlUCVQIMAg0CCgJWAlQCVgIKAgsCVwILAgwCDAJVAlcCCwJXAlYCWAJQAlICWQJSAlQCUgJZAlgCWgJUAlYCVAJaAlkCWwJWAlcCVgJbAloCXAJXAlUCVwJcAlsCXQJVAlMCVQJdAlwCUAJYAl4CXgJOAlACUwJfAl0CXwJTAlECTgJeAmACYAJMAk4CUQJhAl8CYQJRAk8CTAJgAmICYgJKAkwCTwJjAmECYwJPAk0CSgJiAmQCZAJIAkoCTQJlAmMCZQJNAksCSAJkAmYCZgJGAkgCSwJnAmUCZwJLAkkCRgJmAmgCaAJEAkYCSQJpAmcCaQJJAkcCRAJoAmoCagJCAkQCRwJrAmkCawJHAkUCQgJqAmwCbAJAAkICRQJtAmsCbQJFAkMCQAJsAm4CbgI+AkACQwJvAm0CbwJDAkECPgJuAnACcAI8Aj4CQQJxAm8CcQJBAj8CPAJwAnICcgI6AjwCPwJzAnECcwI/Aj0COgJyAnQCdAI4AjoCPQJ1AnMCdQI9AjsCOAJ0AnYCdgI2AjgCOwJ3AnUCdwI7AjkCNgJ2AngCeAIwAjYCOQJ5AncCeQI5AjcCMAJ4AnoCegIxAjACNwJ7AnkCewI3AjUCMQJ6AnwCfAIyAjECNQJ9AnsCfQI1AjQCMgJ8An4CfgIzAjICfwI0AjMCNAJ/An0CMwJ+An8CgAJ6AngCgQJ8AnoCegKAAoECggJ+AnwCfAKBAoICgwJ/An4CfgKCAoMChAJ9An8CfwKDAoQChQJ7An0CfQKEAoUCeAKGAoAChgJ4AnYCewKFAocChwJ5AnsCdgKIAoYCiAJ2AnQCeQKHAokCiQJ3AnkCdAKKAogCigJ0AnICdwKJAosCiwJ1AncCcgKMAooCjAJyAnACdQKLAo0CjQJzAnUCcAKOAowCjgJwAm4CcwKNAo8CjwJxAnMCbgKQAo4CkAJuAmwCcQKPApECkQJvAnECbAKSApACkgJsAmoCbwKRApMCkwJtAm8CagKUApIClAJqAmgCbQKTApUClQJrAm0CaAKWApQClgJoAmYCawKVApcClwJpAmsCZgKYApYCmAJmAmQCaQKXApkCmQJnAmkCZAKaApgCmgJkAmICZwKZApsCmwJlAmcCYgKcApoCnAJiAmACZQKbAp0CnQJjAmUCYAKeApwCngJgAl4CYwKdAp8CnwJhAmMCXgKgAp4CoAJeAlgCYQKfAqECoQJfAmECWAKiAqACogJYAlkCXwKhAqMCowJdAl8CWQKkAqICpAJZAloCXQKjAqUCpQJcAl0CWgKmAqQCpgJaAlsCpwJbAlwCXAKlAqcCWwKnAqYCqAKgAqICqQKiAqQCogKpAqgCqgKkAqYCpAKqAqkCqwKmAqcCpgKrAqoCrAKnAqUCpwKsAqsCrQKlAqMCpQKtAqwCoAKoAq4CrgKeAqACowKvAq0CrwKjAqECngKuArACsAKcAp4CoQKxAq8CsQKhAp8CnAKwArICsgKaApwCnwKzArECswKfAp0CmgKyArQCtAKYApoCnQK1ArMCtQKdApsCmAK0ArYCtgKWApgCmwK3ArUCtwKbApkClgK2ArgCuAKUApYCmQK5ArcCuQKZApcClAK4AroCugKSApQClwK7ArkCuwKXApUCkgK6ArwCvAKQApIClQK9ArsCvQKVApMCkAK8Ar4CvgKOApACkwK/Ar0CvwKTApECjgK+AsACwAKMAo4CkQLBAr8CwQKRAo8CjALAAsICwgKKAowCjwLDAsECwwKPAo0CigLCAsQCxAKIAooCjQLFAsMCxQKNAosCiALEAsYCxgKGAogCiwLHAsUCxwKLAokChgLGAsgCyAKAAoYCiQLJAscCyQKJAocCgALIAsoCygKBAoAChwLLAskCywKHAoUCgQLKAswCzAKCAoEChQLNAssCzQKFAoQCggLMAs4CzgKDAoICzwKEAoMChALPAs0CgwLOAs8C0ALKAsgC0QLMAsoCygLQAtEC0gLOAswCzALRAtIC0wLPAs4CzgLSAtMC1ALNAs8CzwLTAtQC1QLLAs0CzQLUAtUCyALWAtAC1gLIAsYCywLVAtcC1wLJAssCxgLYAtYC2ALGAsQCyQLXAtkC2QLHAskCxALaAtgC2gLEAsICxwLZAtsC2wLFAscCwgLcAtoC3ALCAsACxQLbAt0C3QLDAsUCwALeAtwC3gLAAr4CwwLdAt8C3wLBAsMCvgLgAt4C4AK+ArwCwQLfAuEC4QK/AsECvALiAuAC4gK8AroCvwLhAuMC4wK9Ar8CugLkAuIC5AK6ArgCvQLjAuUC5QK7Ar0CuALmAuQC5gK4ArYCuwLlAucC5wK5ArsCtgLoAuYC6AK2ArQCuQLnAukC6QK3ArkCtALqAugC6gK0ArICtwLpAusC6wK1ArcCsgLsAuoC7AKyArACtQLrAu0C7QKzArUCsALuAuwC7gKwAq4CswLtAu8C7wKxArMCrgLwAu4C8AKuAqgCsQLvAvEC8QKvArECqALyAvAC8gKoAqkCrwLxAvMC8wKtAq8CqQL0AvIC9AKpAqoCrQLzAvUC9QKsAq0CqgL2AvQC9gKqAqsC9wKrAqwCrAL1AvcCqwL3AvYC+ALwAvIC+QLyAvQC8gL5AvgC+QL6AvgC8AL4AvsC+AL6AvsC+wLuAvAC9AL8AvkC/AL0AvYC/AL6AvkC7gL7Av0C+wL6Av0C/QLsAu4C9gL+AvwC/gL2AvcC/gL6AvwC7AL9Av8C/QL6Av8C/wLqAuwC9wIAA/4CAAP6Av4C/wL6AgED6gL/AgEDAgP6AgADAAP3AvUC9QICAwADAQPoAuoCAgP1AvMC6AIBAwMDAQP6AgMDAwPmAugC8wIEAwIDBAP6AgIDBAPzAvEC5gIDAwUDAwP6AgUDBQPkAuYC8QIGAwQDBgP6AgQDBgPxAu8C5AIFAwcDBQP6AgcDBwPiAuQC7wIIAwYDCAP6AgYDBwP6AgkD4gIHAwkDCgP6AggDCAPvAu0C7QIKAwgDCQPgAuICCgPtAusC4AIJAwsDCQP6AgsDCwPeAuAC6wIMAwoDDAP6AgoDDAPrAukC3gILAw0DCwP6Ag0DDQPcAt4C6QIOAwwDDgP6AgwDDgPpAucC3AINAw8DDQP6Ag8DDwPaAtwC5wIQAw4DEAP6Ag4DDwP6AhED2gIPAxEDEgP6AhADEAPnAuUC5QISAxADEQPYAtoCEgPlAuMC2AIRAxMDEQP6AhMDEwPWAtgC4wIUAxIDFAP6AhIDFAPjAuEC1gITAxUDEwP6AhUDFQPQAtYC4QIWAxQDFgP6AhQDFgPhAt8C0AIVAxcDFQP6AhcDFwPRAtAC3wIYAxYDGAP6AhYDFwP6AhkD0QIXAxkDGgP6AhgDGAPfAt0C3QIaAxgDGQPSAtECGgPdAtsC0gIZAxsDGQP6AhsDGwPTAtIC2wIcAxoDHAP6AhoDHAPbAtkC0wIbAx0DGwP6Ah0DHQPUAtMC2QIeAxwDHgP6AhwDHgPZAtcC1AIdAx8DHQP6Ah8DHwPVAtQC1wIgAx4DIAP6Ah4DHwP6AiAD1QIfAyADIAPXAtUCIQMiAyMDIgMhAyQDJAMlAyIDIwMmAyEDJgMjAycDJQMkAygDKAMpAyUDJwMqAyYDKgMnAysDKQMoAywDLAMtAykDKwMuAyoDLgMrAy8DLQMsAzADMAMxAy0DLwMyAy4DMgMvAzMDMQMwAzQDNAM1AzEDMwM2AzIDNgMzAzcDNQM0AzgDOAM5AzUDNwM6AzYDOgM3AzsDOQM4AzwDPAM9AzkDOwM+AzoDPgM7Az8DPQM8A0ADQANBAz0DPwNCAz4DQgM/A0MDQQNAA0QDRANFA0EDQwNGA0IDRgNDA0cDRQNEA0gDSANJA0UDRwNKA0YDSgNHA0sDSQNIA0wDTANNA0kDSwNOA0oDTgNLA08DTQNMA1ADUANRA00DTwNSA04DUgNPA1MDUQNQA1QDVANVA1EDUwNWA1IDVgNTA1cDVQNUA1gDWANZA1UDVwNaA1YDWgNXA1sDWQNYA1wDXANdA1kDWwNeA1oDXgNbA18DXQNcA2ADYANhA10DXwNiA14DYgNfA2MDYQNgA2QDZANlA2EDYwNmA2IDZgNjA2cDZQNkA2gDaANpA2UDZwNqA2YDagNnA2sDaQNoA2wDbANtA2kDawNuA2oDbgNrA28DcANvA20DbQNsA3ADbwNwA24DcQNiA2YDcgNmA2oDZgNyA3EDcwNqA24DagNzA3IDdANuA3ADbgN0A3MDdQNwA2wDcAN1A3QDdgNsA2gDbAN2A3UDYgNxA3cDdwNeA2IDaAN4A3YDeANoA2QDXgN3A3kDeQNaA14DZAN6A3gDegNkA2ADWgN5A3sDewNWA1oDYAN8A3oDfANgA1wDVgN7A30DfQNSA1YDXAN+A3wDfgNcA1gDUgN9A38DfwNOA1IDWAOAA34DgANYA1QDTgN/A4EDgQNKA04DVAOCA4ADggNUA1ADSgOBA4MDgwNGA0oDUAOEA4IDhANQA0wDRgODA4UDhQNCA0YDTAOGA4QDhgNMA0gDQgOFA4cDhwM+A0IDSAOIA4YDiANIA0QDPgOHA4kDiQM6Az4DRAOKA4gDigNEA0ADOgOJA4sDiwM2AzoDQAOMA4oDjANAAzwDNgOLA40DjQMyAzYDPAOOA4wDjgM8AzgDMgONA48DjwMuAzIDOAOQA44DkAM4AzQDLgOPA5EDkQMqAy4DNAOSA5ADkgM0AzADKgORA5MDkwMmAyoDMAOUA5IDlAMwAywDJgOTA5UDlQMhAyYDLAOWA5QDlgMsAygDIQOVA5cDlwMkAyEDmAMoAyQDKAOYA5YDJAOXA5gDmQOTA5EDmgOVA5MDkwOZA5oDmwOXA5UDlQOaA5sDnAOYA5cDlwObA5wDnQOWA5gDmAOcA50DngOUA5YDlgOdA54DkQOfA5kDnwORA48DlAOeA6ADoAOSA5QDjwOhA58DoQOPA40DkgOgA6IDogOQA5IDjQOjA6EDowONA4sDkAOiA6QDpAOOA5ADiwOlA6MDpQOLA4kDjgOkA6YDpgOMA44DiQOnA6UDpwOJA4cDjAOmA6gDqAOKA4wDhwOpA6cDqQOHA4UDigOoA6oDqgOIA4oDhQOrA6kDqwOFA4MDiAOqA6wDrAOGA4gDgwOtA6sDrQODA4EDhgOsA64DrgOEA4YDgQOvA60DrwOBA38DhAOuA7ADsAOCA4QDfwOxA68DsQN/A30DggOwA7IDsgOAA4IDfQOzA7EDswN9A3sDgAOyA7QDtAN+A4ADewO1A7MDtQN7A3kDfgO0A7YDtgN8A34DeQO3A7UDtwN5A3cDfAO2A7gDuAN6A3wDdwO5A7cDuQN3A3EDegO4A7oDugN4A3oDcQO7A7kDuwNxA3IDeAO6A7wDvAN2A3gDcgO9A7sDvQNyA3MDdgO8A74DvgN1A3YDcwO/A70DvwNzA3QDwAN0A3UDdQO+A8ADdAPAA78DwQO5A7sDwgO7A70DuwPCA8EDwwO9A78DvQPDA8IDxAO/A8ADvwPEA8MDxQPAA74DwAPFA8QDxgO+A7wDvgPGA8UDuQPBA8cDxwO3A7kDvAPIA8YDyAO8A7oDtwPHA8kDyQO1A7cDugPKA8gDygO6A7gDtQPJA8sDywOzA7UDuAPMA8oDzAO4A7YDswPLA80DzQOxA7MDtgPOA8wDzgO2A7QDsQPNA88DzwOvA7EDtAPQA84D0AO0A7IDrwPPA9ED0QOtA68DsgPSA9AD0gOyA7ADrQPRA9MD0wOrA60DsAPUA9ID1AOwA64DqwPTA9UD1QOpA6sDrgPWA9QD1gOuA6wDqQPVA9cD1wOnA6kDrAPYA9YD2AOsA6oDpwPXA9kD2QOlA6cDqgPaA9gD2gOqA6gDpQPZA9sD2wOjA6UDqAPcA9oD3AOoA6YDowPbA90D3QOhA6MDpgPeA9wD3gOmA6QDoQPdA98D3wOfA6EDpAPgA94D4AOkA6IDnwPfA+ED4QOZA58DogPiA+AD4gOiA6ADmQPhA+MD4wOaA5kDoAPkA+ID5AOgA54DmgPjA+UD5QObA5oDngPmA+QD5gOeA50DmwPlA+cD5wOcA5sD6AOdA5wDnQPoA+YDnAPnA+gD6QPjA+ED6gPlA+MD4wPpA+oD6wPnA+UD5QPqA+sD7APoA+cD5wPrA+wD7QPmA+gD6APsA+0D7gPkA+YD5gPtA+4D4QPvA+kD7wPhA98D5APuA/AD8APiA+QD3wPxA+8D8QPfA90D4gPwA/ID8gPgA+ID3QPzA/ED8wPdA9sD4APyA/QD9APeA+AD2wP1A/MD9QPbA9kD3gP0A/YD9gPcA94D2QP3A/UD9wPZA9cD3AP2A/gD+APaA9wD1wP5A/cD+QPXA9UD2gP4A/oD+gPYA9oD1QP7A/kD+wPVA9MD2AP6A/wD/APWA9gD0wP9A/sD/QPTA9ED1gP8A/4D/gPUA9YD0QP/A/0D/wPRA88D1AP+AwAEAATSA9QDzwMBBP8DAQTPA80D0gMABAIEAgTQA9IDzQMDBAEEAwTNA8sD0AMCBAQEBATOA9ADywMFBAMEBQTLA8kDzgMEBAYEBgTMA84DyQMHBAUEBwTJA8cDzAMGBAgECATKA8wDxwMJBAcECQTHA8EDygMIBAoECgTIA8oDwQMLBAkECwTBA8IDyAMKBAwEDATGA8gDwgMNBAsEDQTCA8MDxgMMBA4EDgTFA8YDwwMPBA0EDwTDA8QDEATEA8UDxQMOBBAExAMQBA8EEQQJBAsEEgQLBA0ECwQSBBEEEwQNBA8EDQQTBBIEFAQPBBAEDwQUBBMEFQQQBA4EEAQVBBQEFgQOBAwEDgQWBBUECQQRBBcEFwQHBAkEDAQYBBYEGAQMBAoEBwQXBBkEGQQFBAcECgQaBBgEGgQKBAgEBQQZBBsEGwQDBAUECAQcBBoEHAQIBAYEAwQbBB0EHQQBBAMEBgQeBBwEHgQGBAQEAQQdBB8EHwT/AwEEBAQgBB4EIAQEBAIE/wMfBCEEIQT9A/8DAgQiBCAEIgQCBAAE/QMhBCMEIwT7A/0DAAQkBCIEJAQABP4D+wMjBCUEJQT5A/sD/gMmBCQEJgT+A/wD+QMlBCcEJwT3A/kD/AMoBCYEKAT8A/oD9wMnBCkEKQT1A/cD+gMqBCgEKgT6A/gD9QMpBCsEKwTzA/UD+AMsBCoELAT4A/YD8wMrBC0ELQTxA/MD9gMuBCwELgT2A/QD8QMtBC8ELwTvA/ED9AMwBC4EMAT0A/ID7wMvBDEEMQTpA+8D8gMyBDAEMgTyA/AD6QMxBDMEMwTqA+kD8AM0BDIENATwA+4D6gMzBDUENQTrA+oD7gM2BDQENgTuA+0D6wM1BDcENwTsA+sDOATtA+wD7QM4BDYE7AM3BDgEOQQzBDEEOgQ1BDMEMwQ5BDoEOwQ3BDUENQQ6BDsEPAQ4BDcENwQ7BDwEPQQ2BDgEOAQ8BD0EPgQ0BDYENgQ9BD4EMQQ/BDkEPwQxBC8ENAQ+BEAEQAQyBDQELwRBBD8EQQQvBC0EMgRABEIEQgQwBDIELQRDBEEEQwQtBCsEMARCBEQERAQuBDAEKwRFBEMERQQrBCkELgREBEYERgQsBC4EKQRHBEUERwQpBCcELARGBEgESAQqBCwEJwRJBEcESQQnBCUEKgRIBEoESgQoBCoEJQRLBEkESwQlBCMEKARKBEwETAQmBCgEIwRNBEsETQQjBCEEJgRMBE4ETgQkBCYEIQRPBE0ETwQhBB8EJAROBFAEUAQiBCQEHwRRBE8EUQQfBB0EIgRQBFIEUgQgBCIEHQRTBFEEUwQdBBsEIARSBFQEVAQeBCAEGwRVBFMEVQQbBBkEHgRUBFYEVgQcBB4EGQRXBFUEVwQZBBcEHARWBFgEWAQaBBwEFwRZBFcEWQQXBBEEGgRYBFoEWgQYBBoEEQRbBFkEWwQRBBIEGARaBFwEXAQWBBgEEgRdBFsEXQQSBBMEFgRcBF4EXgQVBBYEEwRfBF0EXwQTBBQEYAQUBBUEFQReBGAEFARgBF8EYQRZBFsEYgRbBF0EWwRiBGEEYwRdBF8EXQRjBGIEZARfBGAEXwRkBGMEZQRgBF4EYARlBGQEZgReBFwEXgRmBGUEWQRhBGcEZwRXBFkEXARoBGYEaARcBFoEVwRnBGkEaQRVBFcEWgRqBGgEagRaBFgEVQRpBGsEawRTBFUEWARsBGoEbARYBFYEUwRrBG0EbQRRBFMEVgRuBGwEbgRWBFQEUQRtBG8EbwRPBFEEVARwBG4EcARUBFIETwRvBHEEcQRNBE8EUgRyBHAEcgRSBFAETQRxBHMEcwRLBE0EUAR0BHIEdARQBE4ESwRzBHUEdQRJBEsETgR2BHQEdgROBEwESQR1BHcEdwRHBEkETAR4BHYEeARMBEoERwR3BHkEeQRFBEcESgR6BHgEegRKBEgERQR5BHsEewRDBEUESAR8BHoEfARIBEYEQwR7BH0EfQRBBEMERgR+BHwEfgRGBEQEQQR9BH8EfwQ/BEEERASABH4EgAREBEIEPwR/BIEEgQQ5BD8EQgSCBIAEggRCBEAEOQSBBIMEgwQ6BDkEQASEBIIEhARABD4EOgSDBIUEhQQ7BDoEPgSGBIQEhgQ+BD0EOwSFBIcEhwQ8BDsEiAQ9BDwEPQSIBIYEPASHBIgEiQSDBIEEigSFBIMEgwSJBIoEiwSHBIUEhQSKBIsEjASIBIcEhwSLBIwEjQSGBIgEiASMBI0EjgSEBIYEhgSNBI4EgQSPBIkEjwSBBH8EhASOBJAEkASCBIQEfwSRBI8EkQR/BH0EggSQBJIEkgSABIIEfQSTBJEEkwR9BHsEgASSBJQElAR+BIAEewSVBJMElQR7BHkEfgSUBJYElgR8BH4EeQSXBJUElwR5BHcEfASWBJgEmAR6BHwEdwSZBJcEmQR3BHUEegSYBJoEmgR4BHoEdQSbBJkEmwR1BHMEeASaBJwEnAR2BHgEcwSdBJsEnQRzBHEEdgScBJ4EngR0BHYEcQSfBJ0EnwRxBG8EdASeBKAEoARyBHQEbwShBJ8EoQRvBG0EcgSgBKIEogRwBHIEbQSjBKEEowRtBGsEcASiBKQEpARuBHAEawSlBKMEpQRrBGkEbgSkBKYEpgRsBG4EaQSnBKUEpwRpBGcEbASmBKgEqARqBGwEZwSpBKcEqQRnBGEEagSoBKoEqgRoBGoEYQSrBKkEqwRhBGIEaASqBKwErARmBGgEYgStBKsErQRiBGMEZgSsBK4ErgRlBGYEYwSvBK0ErwRjBGQEsARkBGUEZQSuBLAEZASwBK8EsQSpBKsEsgSrBK0EqwSyBLEEswStBK8ErQSzBLIEtASvBLAErwS0BLMEtQSwBK4EsAS1BLQEtgSuBKwErgS2BLUEqQSxBLcEtwSnBKkErAS4BLYEuASsBKoEpwS3BLkEuQSlBKcEqgS6BLgEugSqBKgEpQS5BLsEuwSjBKUEqAS8BLoEvASoBKYEowS7BL0EvQShBKMEpgS+BLwEvgSmBKQEoQS9BL8EvwSfBKEEpATABL4EwASkBKIEnwS/BMEEwQSdBJ8EogTCBMAEwgSiBKAEnQTBBMMEwwSbBJ0EoATEBMIExASgBJ4EmwTDBMUExQSZBJsEngTGBMQExgSeBJwEmQTFBMcExwSXBJkEnATIBMYEyAScBJoElwTHBMkEyQSVBJcEmgTKBMgEygSaBJgElQTJBMsEywSTBJUEmATMBMoEzASYBJYEkwTLBM0EzQSRBJMElgTOBMwEzgSWBJQEkQTNBM8EzwSPBJEElATQBM4E0ASUBJIEjwTPBNEE0QSJBI8EkgTSBNAE0gSSBJAEiQTRBNME0wSKBIkEkATUBNIE1ASQBI4EigTTBNUE1QSLBIoEjgTWBNQE1gSOBI0EiwTVBNcE1wSMBIsE2ASNBIwEjQTYBNYEjATXBNgE2QTTBNEE2gTVBNME0wTZBNoE2wTXBNUE1QTaBNsE3ATYBNcE1wTbBNwE3QTWBNgE2ATcBN0E3gTUBNYE1gTdBN4E0QTfBNkE3wTRBM8E1ATeBOAE4ATSBNQEzwThBN8E4QTPBM0E0gTgBOIE4gTQBNIEzQTjBOEE4wTNBMsE0ATiBOQE5ATOBNAEywTlBOME5QTLBMkEzgTkBOYE5gTMBM4EyQTnBOUE5wTJBMcEzATmBOgE6ATKBMwExwTpBOcE6QTHBMUEygToBOoE6gTIBMoExQTrBOkE6wTFBMMEyATqBOwE7ATGBMgEwwTtBOsE7QTDBMEExgTsBO4E7gTEBMYEwQTvBO0E7wTBBL8ExATuBPAE8ATCBMQEvwTxBO8E8QS/BL0EwgTwBPIE8gTABMIEvQTzBPEE8wS9BLsEwATyBPQE9AS+BMAEuwT1BPME9QS7BLkEvgT0BPYE9gS8BL4EuQT3BPUE9wS5BLcEvAT2BPgE+AS6BLwEtwT5BPcE+QS3BLEEugT4BPoE+gS4BLoEsQT7BPkE+wSxBLIEuAT6BPwE/AS2BLgEsgT9BPsE/QSyBLMEtgT8BP4E/gS1BLYEswT/BP0E/wSzBLQEAAW0BLUEtQT+BAAFtAQABf8EAQX5BPsEAgX7BP0E+wQCBQEFAwX9BP8E/QQDBQIFBAX/BAAF/wQEBQMFBQUABf4EAAUFBQQFBgX+BPwE/gQGBQUF+QQBBQcFBwX3BPkE/AQIBQYFCAX8BPoE9wQHBQkFCQX1BPcE+gQKBQgFCgX6BPgE9QQJBQsFCwXzBPUE+AQMBQoFDAX4BPYE8wQLBQ0FDQXxBPME9gQOBQwFDgX2BPQE8QQNBQ8FDwXvBPEE9AQQBQ4FEAX0BPIE7wQPBREFEQXtBO8E8gQSBRAFEgXyBPAE7QQRBRMFEwXrBO0E8AQUBRIFFAXwBO4E6wQTBRUFFQXpBOsE7gQWBRQFFgXuBOwE6QQVBRcFFwXnBOkE7AQYBRYFGAXsBOoE5wQXBRkFGQXlBOcE6gQaBRgFGgXqBOgE5QQZBRsFGwXjBOUE6AQcBRoFHAXoBOYE4wQbBR0FHQXhBOME5gQeBRwFHgXmBOQE4QQdBR8FHwXfBOEE5AQgBR4FIAXkBOIE3wQfBSEFIQXZBN8E4gQiBSAFIgXiBOAE2QQhBSMFIwXaBNkE4AQkBSIFJAXgBN4E2gQjBSUFJQXbBNoE3gQmBSQFJgXeBN0E2wQlBScFJwXcBNsEKAXdBNwE3QQoBSYF3AQnBSgFKQUjBSEFKgUlBSMFIwUpBSoFKwUnBSUFJQUqBSsFLAUoBScFJwUrBSwFLQUmBSgFKAUsBS0FLgUkBSYFJgUtBS4FIQUvBSkFLwUhBR8FJAUuBTAFMAUiBSQFHwUxBS8FMQUfBR0FIgUwBTIFMgUgBSIFHQUzBTEFMwUdBRsFIAUyBTQFNAUeBSAFGwU1BTMFNQUbBRkFHgU0BTYFNgUcBR4FGQU3BTUFNwUZBRcFHAU2BTgFOAUaBRwFFwU5BTcFOQUXBRUFGgU4BToFOgUYBRoFFQU7BTkFOwUVBRMFGAU6BTwFPAUWBRgFEwU9BTsFPQUTBREFFgU8BT4FPgUUBRYFEQU/BT0FPwURBQ8FFAU+BUAFQAUSBRQFDwVBBT8FQQUPBQ0FEgVABUIFQgUQBRIFDQVDBUEFQwUNBQsFEAVCBUQFRAUOBRAFCwVFBUMFRQULBQkFDgVEBUYFRgUMBQ4FCQVHBUUFRwUJBQcFDAVGBUgFSAUKBQwFBwVJBUcFSQUHBQEFCgVIBUoFSgUIBQoFAQVLBUkFSwUBBQIFCAVKBUwFTAUGBQgFAgVNBUsFTQUCBQMFBgVMBU4FTgUFBQYFAwVPBU0FTwUDBQQFUAUEBQUFBQVOBVAFBAVQBU8FUQVJBUsFUgVLBU0FSwVSBVEFUwVNBU8FTQVTBVIFVAVPBVAFTwVUBVMFVQVQBU4FUAVVBVQFVgVOBUwFTgVWBVUFSQVRBVcFVwVHBUkFTAVYBVYFWAVMBUoFRwVXBVkFWQVFBUcFSgVaBVgFWgVKBUgFRQVZBVsFWwVDBUUFSAVcBVoFXAVIBUYFQwVbBV0FXQVBBUMFRgVeBVwFXgVGBUQFQQVdBV8FXwU/BUEFRAVgBV4FYAVEBUIFPwVfBWEFYQU9BT8FQgViBWAFYgVCBUAFPQVhBWMFYwU7BT0FQAVkBWIFZAVABT4FOwVjBWUFZQU5BTsFPgVmBWQFZgU+BTwFOQVlBWcFZwU3BTkFPAVoBWYFaAU8BToFNwVnBWkFaQU1BTcFOgVqBWgFagU6BTgFNQVpBWsFawUzBTUFOAVsBWoFbAU4BTYFMwVrBW0FbQUxBTMFNgVuBWwFbgU2BTQFMQVtBW8FbwUvBTEFNAVwBW4FcAU0BTIFLwVvBXEFcQUpBS8FMgVyBXAFcgUyBTAFKQVxBXMFcwUqBSkFMAV0BXIFdAUwBS4FKgVzBXUFdQUrBSoFLgV2BXQFdgUuBS0FKwV1BXcFdwUsBSsFeAUtBSwFLQV4BXYFLAV3BXgFeQVzBXEFegV1BXMFcwV5BXoFewV3BXUFdQV6BXsFfAV4BXcFdwV7BXwFfQV2BXgFeAV8BX0FfgV0BXYFdgV9BX4FcQV/BXkFfwVxBW8FdAV+BYAFgAVyBXQFbwWBBX8FgQVvBW0FcgWABYIFggVwBXIFbQWDBYEFgwVtBWsFcAWCBYQFhAVuBXAFawWFBYMFhQVrBWkFbgWEBYYFhgVsBW4FaQWHBYUFhwVpBWcFbAWGBYgFiAVqBWwFZwWJBYcFiQVnBWUFagWIBYoFigVoBWoFZQWLBYkFiwVlBWMFaAWKBYwFjAVmBWgFYwWNBYsFjQVjBWEFZgWMBY4FjgVkBWYFYQWPBY0FjwVhBV8FZAWOBZAFkAViBWQFXwWRBY8FkQVfBV0FYgWQBZIFkgVgBWIFXQWTBZEFkwVdBVsFYAWSBZQFlAVeBWAFWwWVBZMFlQVbBVkFXgWUBZYFlgVcBV4FWQWXBZUFlwVZBVcFXAWWBZgFmAVaBVwFVwWZBZcFmQVXBVEFWgWYBZoFmgVYBVoFUQWbBZkFmwVRBVIFWAWaBZwFnAVWBVgFUgWdBZsFnQVSBVMFVgWcBZ4FngVVBVYFUwWfBZ0FnwVTBVQFoAVUBVUFVQWeBaAFVAWgBZ8FoQWZBZsFogWbBZ0FmwWiBaEFowWdBZ8FnQWjBaIFpAWfBaAFnwWkBaMFpQWgBZ4FoAWlBaQFpgWeBZwFngWmBaUFmQWhBacFpwWXBZkFnAWoBaYFqAWcBZoFlwWnBakFqQWVBZcFmgWqBagFqgWaBZgFlQWpBasFqwWTBZUFmAWsBaoFrAWYBZYFkwWrBa0FrQWRBZMFlgWuBawFrgWWBZQFkQWtBa8FrwWPBZEFlAWwBa4FsAWUBZIFjwWvBbEFsQWNBY8FkgWyBbAFsgWSBZAFjQWxBbMFswWLBY0FkAW0BbIFtAWQBY4FiwWzBbUFtQWJBYsFjgW2BbQFtgWOBYwFiQW1BbcFtwWHBYkFjAW4BbYFuAWMBYoFhwW3BbkFuQWFBYcFigW6BbgFugWKBYgFhQW5BbsFuwWDBYUFiAW8BboFvAWIBYYFgwW7Bb0FvQWBBYMFhgW+BbwFvgWGBYQFgQW9Bb8FvwV/BYEFhAXABb4FwAWEBYIFfwW/BcEFwQV5BX8FggXCBcAFwgWCBYAFeQXBBcMFwwV6BXkFgAXEBcIFxAWABX4FegXDBcUFxQV7BXoFfgXGBcQFxgV+BX0FewXFBccFxwV8BXsFyAV9BXwFfQXIBcYFfAXHBcgFyQXDBcEFygXFBcMFwwXJBcoFywXHBcUFxQXKBcsFzAXIBccFxwXLBcwFzQXGBcgFyAXMBc0FzgXEBcYFxgXNBc4FwQXPBckFzwXBBb8FxAXOBdAF0AXCBcQFvwXRBc8F0QW/Bb0FwgXQBdIF0gXABcIFvQXTBdEF0wW9BbsFwAXSBdQF1AW+BcAFuwXVBdMF1QW7BbkFvgXUBdYF1gW8Bb4FuQXXBdUF1wW5BbcFvAXWBdgF2AW6BbwFtwXZBdcF2QW3BbUFugXYBdoF2gW4BboFtQXbBdkF2wW1BbMFuAXaBdwF3AW2BbgFswXdBdsF3QWzBbEFtgXcBd4F3gW0BbYFsQXfBd0F3wWxBa8FtAXeBeAF4AWyBbQFrwXhBd8F4QWvBa0FsgXgBeIF4gWwBbIFrQXjBeEF4wWtBasFsAXiBeQF5AWuBbAFqwXlBeMF5QWrBakFrgXkBeYF5gWsBa4FqQXnBeUF5wWpBacFrAXmBegF6AWqBawFpwXpBecF6QWnBaEFqgXoBeoF6gWoBaoFoQXrBekF6wWhBaIFqAXqBewF7AWmBagFogXtBesF7QWiBaMFpgXsBe4F7gWlBaYFowXvBe0F7wWjBaQF8AWkBaUFpQXuBfAFpAXwBe8F8QXpBesF8gXrBe0F6wXyBfEF8wXtBe8F7QXzBfIF9AXvBfAF7wX0BfMF9QXwBe4F8AX1BfQF9gXuBewF7gX2BfUF6QXxBfcF9wXnBekF7AX4BfYF+AXsBeoF5wX3BfkF+QXlBecF6gX6BfgF+gXqBegF5QX5BfsF+wXjBeUF6AX8BfoF/AXoBeYF4wX7Bf0F/QXhBeMF5gX+BfwF/gXmBeQF4QX9Bf8F/wXfBeEF5AUABv4FAAbkBeIF3wX/BQEGAQbdBd8F4gUCBgAGAgbiBeAF3QUBBgMGAwbbBd0F4AUEBgIGBAbgBd4F2wUDBgUGBQbZBdsF3gUGBgQGBgbeBdwF2QUFBgcGBwbXBdkF3AUIBgYGCAbcBdoF1wUHBgkGCQbVBdcF2gUKBggGCgbaBdgF1QUJBgsGCwbTBdUF2AUMBgoGDAbYBdYF0wULBg0GDQbRBdMF1gUOBgwGDgbWBdQF0QUNBg8GDwbPBdEF1AUQBg4GEAbUBdIFzwUPBhEGEQbJBc8F0gUSBhAGEgbSBdAFyQURBhMGEwbKBckF0AUUBhIGFAbQBc4FygUTBhUGFQbLBcoFzgUWBhQGFgbOBc0FywUVBhcGFwbMBcsFGAbNBcwFzQUYBhYGzAUXBhgGGQYTBhEGGgYVBhMGEwYZBhoGGQYbBhoGEQYcBhkGHAYbBhkGHAYRBg8GFQYaBh0GHQYXBhUGGgYbBh0GDwYeBhwGHgYbBhwGHgYPBg0GFwYdBh8GHwYYBhcGHQYbBh8GDQYgBh4GIAYbBh4GIAYNBgsGGAYfBiEGHwYbBiEGIgYbBiAGCwYiBiAGIQYbBiMGIQYWBhgGFgYhBiMGIgYLBgkGIwYUBhYGCQYkBiIGJAYbBiIGJAYJBgcGFAYjBiUGIwYbBiUGJQYSBhQGBwYmBiQGJgYbBiQGJgYHBgUGEgYlBicGJQYbBicGJwYQBhIGBQYoBiYGKAYbBiYGKAYFBgMGEAYnBikGJwYbBikGKgYbBigGAwYqBigGKQYbBisGKQYOBhAGDgYpBisGKgYDBgEGKwYMBg4GAQYsBioGLAYbBioGLAYBBv8FDAYrBi0GKwYbBi0GLQYKBgwG/wUuBiwGLgYbBiwGLgb/Bf0FCgYtBi8GLQYbBi8GLwYIBgoG/QUwBi4GMAYbBi4GMAb9BfsFCAYvBjEGLwYbBjEGMgYbBjAG+wUyBjAGMQYbBjMGMQYGBggGBgYxBjMGMgb7BfkFMwYEBgYG+QU0BjIGNAYbBjIGNAb5BfcFBAYzBjUGMwYbBjUGNQYCBgQG9wU2BjQGNgYbBjQGNgb3BfEFAgY1BjcGNQYbBjcGNwYABgIG8QU4BjYGOAYbBjYGOAbxBfIFAAY3BjkGNwYbBjkGOgYbBjgG8gU6BjgGOQYbBjsGOQb+BQAG/gU5BjsGOgbyBfMFOwb8Bf4F8wU8BjoGPAYbBjoGPAbzBfQF/AU7Bj0GOwYbBj0GPQb6BfwF9AU+BjwGPgYbBjwGPgb0BfUF+gU9Bj8GPQYbBj8GPwb4BfoF9QVABj4GQAYbBj4GQAb1BfYF+AU/BkEGPwYbBkEGQQYbBkAG9gVBBkAGQQb2BfgF","tex":"img/x/f7395b475f66.webp"};
})(this);

// ---- m3d_cam.js
// The game's camera (HAIKYU!! FLY HIGH): lenses, areas and blend curves from asset/lens.ab, the switch rules from the table
// cameraconf, slow motion and shake from cameraeffect. Written by tools/models3d/game/cam_pack.py - do not edit by hand.
(function (root) {
'use strict';
const HFH = root.HFH = root.HFH || {};
HFH.M3D_CAM = {"v":1,"court":[35.0,18.0],"K":[0.25,90,0.7,1],"maxAngle":90,"maxAngV":120,"endDelay":800,"lens":{"1":{"fov":30.0,"upd":0,"act":1,"stay":30.0,"next":-1,"spec":28,"f":[2,5.0,4.0,0.01,1],"l":[1,5.0,4.0,0.01,1],"dyn":1,"out":1.0,"push":-1.0,"in":1.5,"disc":1,"style":1,"path":-1,"tr":[[20,0.0,0,1],[28,0.8,3,1],[7,0.0,0,1]]},"2":{"fov":28.0,"upd":0,"act":1,"stay":0.5,"next":3,"spec":-1,"f":[3,0.0,0.0,0.0,0],"l":[4,0.0,0.0,0.0,0],"dyn":0,"out":1.0,"push":0.0,"in":1.0,"disc":0,"style":0,"path":-1,"tr":[]},"3":{"fov":28.0,"upd":0,"act":0,"stay":30.0,"next":-1,"spec":-1,"f":[6,0.0,0.0,0.0,0],"l":[4,0.0,0.0,0.0,0],"dyn":0,"out":0.6,"push":3.2,"in":1.0,"disc":0,"style":7,"path":1,"tr":[]},"4":{"fov":38.0,"upd":0,"act":0,"stay":0.5,"next":10,"spec":-1,"f":[19,0.0,0.0,0.0,0],"l":[20,0.0,0.0,0.0,0],"dyn":0,"out":1.0,"push":0.0,"in":1.0,"disc":0,"style":0,"path":-1,"tr":[]},"5":{"fov":30.0,"upd":0,"act":1,"stay":30.0,"next":-1,"spec":-1,"f":[9,0.0,0.0,0.0,0],"l":[10,0.0,2.0,0.15,1],"dyn":0,"out":1.0,"push":0.15,"in":1.0,"disc":0,"style":7,"path":1,"tr":[]},"6":{"fov":30.0,"upd":0,"act":1,"stay":30.0,"next":-1,"spec":-1,"f":[11,10.0,2.5,0.2,0],"l":[12,10.0,1.5,0.3,0],"dyn":1,"out":1.0,"push":-1.0,"in":0.5,"disc":0,"style":1,"path":1,"tr":[]},"7":{"fov":30.0,"upd":0,"act":1,"stay":30.0,"next":-1,"spec":1,"f":[13,30.0,0.5,0.3,0],"l":[14,30.0,0.5,0.3,0],"dyn":1,"out":1.0,"push":-1.0,"in":0.6,"disc":0,"style":1,"path":1,"tr":[]},"8":{"fov":35.6,"upd":0,"act":1,"stay":30.0,"next":-1,"spec":29,"f":[15,10.0,3.0,0.0,1],"l":[16,10.0,3.0,0.2,1],"dyn":1,"out":1.0,"push":-1.0,"in":1.5,"disc":1,"style":1,"path":-1,"tr":[[29,0.8,3,1],[6,0.0,0,0]]},"9":{"fov":27.9,"upd":0,"act":1,"stay":30.0,"next":-1,"spec":-1,"f":[17,30.0,2.0,0.2,1],"l":[18,30.0,2.0,0.2,1],"dyn":1,"out":1.0,"push":-1.0,"in":0.65,"disc":0,"style":1,"path":1,"tr":[]},"10":{"fov":38.0,"upd":0,"act":0,"stay":30.0,"next":-1,"spec":-1,"f":[26,0.0,0.0,0.0,0],"l":[20,0.0,0.0,0.0,0],"dyn":0,"out":0.6,"push":3.2,"in":1.0,"disc":0,"style":7,"path":1,"tr":[]},"11":{"fov":27.5,"upd":0,"act":1,"stay":30.0,"next":-1,"spec":-1,"f":[21,30.0,2.0,0.1,1],"l":[22,30.0,2.0,0.3,1],"dyn":1,"out":1.0,"push":-1.0,"in":1.5,"disc":0,"style":1,"path":2,"tr":[]},"12":{"fov":40.0,"upd":0,"act":1,"stay":0.5,"next":13,"spec":-1,"f":[23,0.0,-1.0,0.0,0],"l":[24,0.0,-1.0,0.0,0],"dyn":0,"out":1.0,"push":0.0,"in":1.0,"disc":0,"style":0,"path":-1,"tr":[]},"13":{"fov":40.0,"upd":0,"act":0,"stay":30.0,"next":-1,"spec":-1,"f":[25,0.0,-1.0,0.0,0],"l":[24,0.0,-1.0,0.0,0],"dyn":0,"out":0.6,"push":3.2,"in":1.0,"disc":0,"style":7,"path":1,"tr":[]},"14":{"fov":31.0,"upd":0,"act":1,"stay":30.0,"next":-1,"spec":-1,"f":[29,25.0,0.6,1.0,0],"l":[30,25.0,1.2,0.25,1],"dyn":1,"out":1.0,"push":-1.0,"in":0.75,"disc":0,"style":1,"path":-1,"tr":[]},"15":{"fov":35.6,"upd":1,"act":1,"stay":30.0,"next":-1,"spec":-1,"f":[85,20.0,2.5,0.4,1],"l":[86,20.0,2.5,0.4,1],"dyn":0,"out":1.0,"push":10.0,"in":12.0,"disc":0,"style":6,"path":-1,"tr":[]},"16":{"fov":37.0,"upd":0,"act":1,"stay":0.0,"next":-1,"spec":-1,"f":[31,0.0,-1.0,0.0,1],"l":[32,0.0,-1.0,0.0,1],"dyn":0,"out":1.0,"push":0.0,"in":1.0,"disc":0,"style":0,"path":-1,"tr":[]},"17":{"fov":30.0,"upd":0,"act":0,"stay":30.0,"next":-1,"spec":-1,"f":[33,0.0,0.0,1.0,2],"l":[34,0.0,1.2,0.1,2],"dyn":0,"out":1.0,"push":0.7,"in":0.75,"disc":0,"style":1,"path":-1,"tr":[]},"18":{"fov":35.0,"upd":0,"act":1,"stay":30.0,"next":-1,"spec":-1,"f":[35,1.0,4.0,0.1,2],"l":[36,1.0,4.0,0.1,2],"dyn":0,"out":1.0,"push":1.0,"in":1.0,"disc":0,"style":1,"path":1,"tr":[]},"19":{"fov":16.0,"upd":0,"act":1,"stay":0.8,"next":20,"spec":-1,"f":[37,0.0,-1.0,0.0,0],"l":[38,0.0,-1.0,0.0,0],"dyn":0,"out":1.0,"push":0.0,"in":1.0,"disc":0,"style":0,"path":-1,"tr":[]},"20":{"fov":16.0,"upd":0,"act":1,"stay":0.0,"next":-1,"spec":-1,"f":[39,0.0,-1.0,0.0,0],"l":[40,0.0,-1.0,0.0,0],"dyn":0,"out":1.0,"push":2.8,"in":1.0,"disc":0,"style":1,"path":-1,"tr":[]},"21":{"fov":25.0,"upd":0,"act":1,"stay":30.0,"next":-1,"spec":-1,"f":[41,0.0,-1.0,0.0,1],"l":[42,0.0,-1.0,0.0,1],"dyn":1,"out":1.0,"push":-1.0,"in":1.0,"disc":0,"style":1,"path":-1,"tr":[]},"22":{"fov":33.0,"upd":0,"act":1,"stay":30.0,"next":-1,"spec":-1,"f":[43,0.0,-1.0,0.0,0],"l":[44,0.0,-1.0,0.0,0],"dyn":1,"out":1.0,"push":-1.0,"in":6.0,"disc":0,"style":7,"path":3,"tr":[]},"24":{"fov":30.0,"upd":0,"act":1,"stay":0.0,"next":27,"spec":-1,"f":[47,0.0,-1.0,0.0,0],"l":[48,0.0,-1.0,0.0,0],"dyn":1,"out":1.0,"push":-1.0,"in":0.5,"disc":0,"style":1,"path":1,"tr":[]},"26":{"fov":25.0,"upd":0,"act":0,"stay":30.0,"next":-1,"spec":-1,"f":[51,0.0,-1.0,0.0,0],"l":[52,0.0,-1.0,0.0,0],"dyn":1,"out":1.0,"push":-1.0,"in":0.5,"disc":0,"style":1,"path":-1,"tr":[]},"27":{"fov":30.0,"upd":0,"act":1,"stay":30.0,"next":-1,"spec":-1,"f":[53,0.0,-1.0,0.0,0],"l":[54,0.0,-1.0,0.0,0],"dyn":0,"out":1.0,"push":0.8,"in":1.0,"disc":0,"style":6,"path":1,"tr":[]},"28":{"fov":25.0,"upd":0,"act":1,"stay":30.0,"next":-1,"spec":1,"f":[55,5.0,4.0,0.3,1],"l":[56,5.0,4.0,0.3,1],"dyn":0,"out":1.0,"push":1.0,"in":1.0,"disc":0,"style":3,"path":-1,"tr":[]},"29":{"fov":30.0,"upd":0,"act":1,"stay":30.0,"next":-1,"spec":8,"f":[57,10.0,3.0,0.2,1],"l":[58,10.0,3.0,0.3,1],"dyn":0,"out":1.0,"push":1.0,"in":1.0,"disc":0,"style":3,"path":-1,"tr":[]},"30":{"fov":35.0,"upd":0,"act":1,"stay":30.0,"next":-1,"spec":-1,"f":[35,1.0,4.0,0.1,2],"l":[36,1.0,4.0,0.1,2],"dyn":0,"out":1.0,"push":1.0,"in":1.0,"disc":0,"style":1,"path":1,"tr":[]},"31":{"fov":30.0,"upd":0,"act":1,"stay":0.3,"next":33,"spec":-1,"f":[46,0.0,-1.0,0.0,0],"l":[45,0.0,-1.0,0.0,0],"dyn":0,"out":1.0,"push":0.0,"in":1.0,"disc":0,"style":0,"path":-1,"tr":[]},"32":{"fov":30.0,"upd":0,"act":1,"stay":30.0,"next":-1,"spec":-1,"f":[59,1.0,0.0,0.0,0],"l":[60,1.0,0.0,0.0,0],"dyn":0,"out":1.0,"push":0.0,"in":1.0,"disc":0,"style":0,"path":-1,"tr":[]},"33":{"fov":30.0,"upd":0,"act":1,"stay":2.5,"next":32,"spec":-1,"f":[61,0.0,-1.0,0.0,0],"l":[62,0.0,-1.0,0.0,0],"dyn":0,"out":1.0,"push":2.6,"in":1.0,"disc":0,"style":7,"path":1,"tr":[]},"34":{"fov":30.0,"upd":0,"act":1,"stay":0.0,"next":-1,"spec":-1,"f":[63,5.0,4.0,0.1,1],"l":[64,5.0,40.0,0.1,1],"dyn":0,"out":1.0,"push":0.0,"in":1.0,"disc":0,"style":0,"path":-1,"tr":[]},"35":{"fov":30.0,"upd":0,"act":1,"stay":0.0,"next":36,"spec":-1,"f":[65,0.0,-1.0,0.0,0],"l":[66,0.0,-1.0,0.0,0],"dyn":0,"out":1.0,"push":0.0,"in":1.0,"disc":0,"style":0,"path":-1,"tr":[]},"36":{"fov":30.0,"upd":0,"act":1,"stay":0.0,"next":-1,"spec":-1,"f":[67,0.0,-1.0,0.0,0],"l":[68,0.0,-1.0,0.0,0],"dyn":0,"out":1.0,"push":0.8,"in":1.0,"disc":0,"style":6,"path":-1,"tr":[]},"37":{"fov":30.0,"upd":0,"act":1,"stay":0.0,"next":-1,"spec":-1,"f":[69,30.0,0.5,0.3,0],"l":[70,30.0,0.5,0.3,0],"dyn":1,"out":1.0,"push":0.0,"in":0.6,"disc":0,"style":1,"path":1,"tr":[]},"38":{"fov":30.0,"upd":0,"act":1,"stay":0.0,"next":-1,"spec":-1,"f":[71,30.0,2.0,0.2,0],"l":[72,30.0,2.0,0.2,0],"dyn":0,"out":1.0,"push":0.6,"in":1.0,"disc":0,"style":6,"path":-1,"tr":[]},"39":{"fov":30.0,"upd":0,"act":1,"stay":4.2,"next":-1,"spec":-1,"f":[73,0.0,-1.0,0.0,0],"l":[74,0.0,-1.0,0.0,0],"dyn":0,"out":1.0,"push":4.8,"in":1.0,"disc":0,"style":7,"path":1,"tr":[]},"40":{"fov":30.0,"upd":0,"act":1,"stay":0.3,"next":39,"spec":-1,"f":[75,0.0,-1.0,0.0,0],"l":[76,0.0,-1.0,0.0,0],"dyn":0,"out":1.0,"push":0.0,"in":1.0,"disc":0,"style":0,"path":-1,"tr":[]},"41":{"fov":30.0,"upd":0,"act":1,"stay":0.0,"next":-1,"spec":-1,"f":[77,0.0,0.0,0.5,0],"l":[78,5.0,0.0,0.5,0],"dyn":0,"out":1.0,"push":0.0,"in":1.0,"disc":0,"style":0,"path":-1,"tr":[]},"42":{"fov":16.0,"upd":0,"act":1,"stay":30.0,"next":-1,"spec":-1,"f":[79,25.0,0.5,0.1,0],"l":[80,6.0,0.1,0.6,0],"dyn":1,"out":1.0,"push":-1.0,"in":0.5,"disc":0,"style":1,"path":-1,"tr":[]},"43":{"fov":32.0,"upd":1,"act":1,"stay":0.0,"next":-1,"spec":-1,"f":[81,10.0,-1.0,0.0,1],"l":[82,10.0,-1.0,0.0,1],"dyn":0,"out":1.0,"push":10.0,"in":12.0,"disc":0,"style":6,"path":-1,"tr":[]},"44":{"fov":32.0,"upd":1,"act":1,"stay":0.0,"next":-1,"spec":-1,"f":[83,10.0,-1.0,0.0,1],"l":[84,10.0,-1.0,0.0,1],"dyn":0,"out":1.5,"push":0.0,"in":5.0,"disc":0,"style":0,"path":-1,"tr":[]},"45":{"fov":30.0,"upd":0,"act":1,"stay":2.5,"next":46,"spec":-1,"f":[87,0.0,-1.0,0.0,0],"l":[88,0.0,-1.0,0.0,0],"dyn":0,"out":1.0,"push":0.0,"in":1.0,"disc":0,"style":0,"path":-1,"tr":[]},"46":{"fov":35.0,"upd":0,"act":1,"stay":0.0,"next":-1,"spec":-1,"f":[89,10.0,-1.0,0.0,0],"l":[90,10.0,-1.0,0.0,0],"dyn":0,"out":1.0,"push":0.0,"in":1.0,"disc":0,"style":0,"path":-1,"tr":[]}},"area":{"1":{"p":[-1.98,0.0,-7.0,-1.98,0.0,7.0,-2.014,0.0,-7.0,-2.014,0.0,7.0],"d":[-0.36,0.0,0.0],"m":0,"cx":[[0.22,0.0,0.0,0.0],[0.78,1.0,0.0,0.0]],"cz":[[0.22,0.0,0.0,0.0],[0.78,1.0,0.0,0.0]]},"2":{"p":[-0.09,0.0,-6.5,-0.09,0.0,6.5,-0.2,0.0,-6.5,-0.2,0.0,6.5],"d":[16.96,8.89,0.0],"m":0,"cx":[[0.22,0.0,0.0,0.0],[0.78,1.0,0.0,0.0]],"cz":[[0.22,0.0,0.0,0.0],[0.78,1.0,0.0,0.0]]},"3":{"p":[0.05,0.0,-6.0,0.05,0.0,-4.75,-0.968,0.0,-6.0,-0.968,0.0,-4.75],"d":[6.04,0.737,-1.25],"m":1,"cx":[[0.0,0.0,0.0,0.0],[1.0,1.0,0.0,0.0]],"cz":[[0.0,0.0,0.0,0.0],[1.0,1.0,0.0,0.0]]},"4":{"p":[8.85,0.0,-17.57,8.85,0.0,17.5,-4.615,0.0,-17.57,-4.615,0.0,17.5],"d":[-2.14,1.0,0.0],"m":0,"cx":[[0.0,0.0,1.0,1.0],[1.0,1.0,1.0,1.0]],"cz":[[0.0,0.0,1.0,1.0],[1.0,1.0,1.0,1.0]]},"5":{"p":[8.29,0.0,-13.0,8.29,0.0,13.0,1.46,-0.21,-13.0,1.46,-0.21,13.0],"d":[5.09,4.45,0.0],"m":0,"cx":[[0.0,0.0,0.0,0.0],[1.0,1.0,0.0,0.0]],"cz":[[0.0,0.0,0.0,0.0],[1.0,1.0,0.0,0.0]]},"6":{"p":[0.04,0.0,0.417,0.04,0.0,1.263,-0.59,0.0,0.417,-0.59,0.0,1.263],"d":[7.68,0.849,-1.597],"m":1,"cx":[[0.0,0.0,0.0,0.0],[1.0,1.0,0.0,0.0]],"cz":[[0.0,0.0,0.0,0.0],[1.0,1.0,0.0,0.0]]},"7":{"p":[-0.5,0.0,-6.0,-0.5,0.0,6.0,-0.59,0.0,-6.0,-0.59,0.0,6.0],"d":[20.89,9.21,0.0],"m":0,"cx":[[0.0,0.0,1.0,1.0],[1.0,1.0,1.0,1.0]],"cz":[[0.0,0.0,1.0,1.0],[1.0,1.0,1.0,1.0]]},"8":{"p":[-0.5,0.0,-6.0,-0.5,0.0,6.0,-0.59,0.0,-6.0,-0.59,0.0,6.0],"d":[0.0,0.0,0.0],"m":0,"cx":[[0.0,0.0,1.0,1.0],[1.0,1.0,1.0,1.0]],"cz":[[0.0,0.0,1.0,1.0],[1.0,1.0,1.0,1.0]]},"9":{"p":[-0.148,0.0,-1.06,-0.148,0.0,-0.2,-0.4,0.0,-1.06,-0.4,0.0,-0.2],"d":[0.66,4.315,-19.81],"m":1,"cx":[[0.0,0.0,1.0,1.0],[1.0,1.0,1.0,1.0]],"cz":[[0.0,0.0,1.0,1.0],[1.0,1.0,1.0,1.0]]},"11":{"p":[7.0,0.0,-3.97,7.0,0.0,-2.84,-7.0,0.0,-3.97,-7.0,0.0,-2.84],"d":[0.0,1.0,-11.19],"m":0,"cx":[[0.0,1.0,-0.0299,-0.0299],[1.0,0.0,-0.0458,-0.0458]],"cz":[[0.0,0.0,0.0,0.0],[1.0,1.0,0.0,0.0]]},"12":{"p":[6.0,-1.06,-0.5,6.0,0.26,0.0,-6.0,-1.06,-0.5,-6.0,0.26,0.0],"d":[0.0,2.22,0.27],"m":0,"cx":[[0.0,0.0,0.0,0.0],[1.0,1.0,0.0,0.0]],"cz":[[0.0,0.0,0.0,0.0],[1.0,1.0,0.0,0.0]]},"13":{"p":[2.83,0.0,-5.56,2.83,0.0,-3.23,1.85,0.0,-5.56,1.85,0.0,-3.23],"d":[4.61,3.45,16.62],"m":1,"cx":[[0.0,0.0,0.0,0.0],[1.0,1.0,0.0,0.0]],"cz":[[0.0,0.0,0.0,0.0],[1.0,1.0,0.0,0.0]]},"14":{"p":[-0.01,0.0,3.26,-0.01,0.0,5.1,-1.85,0.0,3.26,-1.85,0.0,5.1],"d":[0.87,0.84,-5.76],"m":1,"cx":[[0.0,0.0,0.0,0.0],[1.0,1.0,0.0,0.0]],"cz":[[0.0,0.0,0.0,0.0],[1.0,1.0,0.0,0.0]]},"15":{"p":[-0.02,0.0,-4.0,-0.02,0.0,-0.452,-0.1,0.0,-4.0,-0.1,0.0,-0.452],"d":[13.7,6.45,-2.29],"m":1,"cx":[[0.0,0.0,0.0,0.0],[1.0,1.0,0.0,0.0]],"cz":[[0.0,0.0,0.0,0.0],[1.0,1.0,0.0,0.0]]},"16":{"p":[-4.32,0.0,2.5,-4.32,0.0,6.68,-4.42,0.0,2.5,-4.42,0.0,6.68],"d":[4.86,0.92,-8.88],"m":1,"cx":[[0.0,0.0,0.0,0.0],[1.0,1.0,0.0,0.0]],"cz":[[0.0,0.0,0.0,0.0],[1.0,1.0,0.0,0.0]]},"17":{"p":[-0.042,0.0,-1.704,-0.042,0.0,-0.06,-0.41,0.0,-1.704,-0.41,0.0,-0.06],"d":[16.78,7.83,-3.276],"m":1,"cx":[[0.0,0.0,0.0,0.0],[1.0,1.0,0.0,0.0]],"cz":[[0.0,0.0,0.0,0.0],[1.0,1.0,0.0,0.0]]},"18":{"p":[-1.36,0.0,3.27,-1.36,0.0,7.11,-2.1,0.0,3.27,-2.1,0.0,7.11],"d":[2.7,1.93,-8.14],"m":1,"cx":[[0.0,0.0,0.0,0.0],[1.0,1.0,0.0,0.0]],"cz":[[0.0,0.0,0.0,0.0],[1.0,1.0,0.0,0.0]]},"19":{"p":[0.3,0.0,-4.813,0.3,0.0,-4.037,-0.41,0.0,-4.813,-0.41,0.0,-4.037],"d":[0.75,0.97,-2.09],"m":1,"cx":[[0.0,0.0,0.0,0.0],[1.0,1.0,0.0,0.0]],"cz":[[0.0,0.0,0.0,0.0],[1.0,1.0,0.0,0.0]]},"20":{"p":[1.89,0.0,5.64,1.89,0.0,11.04,-9.41,0.0,5.64,-9.41,0.0,11.04],"d":[3.7,1.05,-18.27],"m":1,"cx":[[0.0,0.0,0.0,0.0],[1.0,1.0,0.0,0.0]],"cz":[[0.0,0.0,0.0,0.0],[1.0,1.0,0.0,0.0]]},"22":{"p":[-1.48,0.0,-4.37,-1.48,0.0,0.45,-1.75,0.0,-4.37,-1.75,0.0,0.45],"d":[1.87,1.36,-1.75],"m":1,"cx":[[0.0,0.0,1.0,1.0],[1.0,1.0,1.0,1.0]],"cz":[[0.0,0.0,1.0,1.0],[1.0,1.0,1.0,1.0]]},"21":{"p":[0.54,0.0,-3.72,0.54,0.0,0.2,0.35,0.0,-3.72,0.35,0.0,0.2],"d":[14.31,7.59,-3.145],"m":1,"cx":[[0.0,0.0,1.0,1.0],[1.0,1.0,1.0,1.0]],"cz":[[0.0,0.0,1.0,1.0],[1.0,1.0,1.0,1.0]]},"23":{"p":[0.05,0.0,-6.0,0.05,0.0,-4.75,-0.608,0.0,-6.0,-0.608,0.0,-4.75],"d":[-1.61,1.36,-1.315],"m":1,"cx":[[0.0,0.0,0.0,0.0],[1.0,1.0,0.0,0.0]],"cz":[[0.0,0.0,0.0,0.0],[1.0,1.0,0.0,0.0]]},"24":{"p":[6.54,0.0,-13.48,6.54,0.0,-5.95,-3.96,0.0,-13.48,-3.96,0.0,-5.95],"d":[-2.14,0.92,-1.03],"m":1,"cx":[[0.0,0.0,1.0,1.0],[1.0,1.0,1.0,1.0]],"cz":[[0.0,0.0,1.0,1.0],[1.0,1.0,1.0,1.0]]},"25":{"p":[0.05,0.0,-6.0,0.05,0.0,-4.75,-0.968,0.0,-6.0,-0.968,0.0,-4.75],"d":[-1.17,1.19,1.3],"m":1,"cx":[[0.0,0.0,0.0,0.0],[1.0,1.0,0.0,0.0]],"cz":[[0.0,0.0,0.0,0.0],[1.0,1.0,0.0,0.0]]},"26":{"p":[0.3,0.0,-4.813,0.3,0.0,-4.037,-0.41,0.0,-4.813,-0.41,0.0,-4.037],"d":[1.82,1.43,1.57],"m":1,"cx":[[0.0,0.0,0.0,0.0],[1.0,1.0,0.0,0.0]],"cz":[[0.0,0.0,0.0,0.0],[1.0,1.0,0.0,0.0]]},"29":{"p":[-3.93,0.0,-1.923,-3.93,0.0,2.48,-4.22,0.0,-1.923,-4.22,0.0,2.48],"d":[15.39,2.45,-6.33],"m":1,"cx":[[0.0,0.0,0.0,0.0],[1.0,1.0,0.0,0.0]],"cz":[[0.0,0.0,0.0,0.0],[1.0,1.0,0.0,0.0]]},"30":{"p":[2.5,0.0,-5.02,2.5,0.0,6.91,2.16,0.0,-5.02,2.16,0.0,6.91],"d":[-1.94,1.09,-5.83],"m":1,"cx":[[0.0,0.0,0.0,0.0],[1.0,1.0,0.0,0.0]],"cz":[[0.0,0.0,0.0,0.0],[1.0,1.0,0.0,0.0]]},"31":{"p":[5.0,0.0,2.2,5.0,0.0,10.77,4.79,0.0,2.2,4.79,0.0,10.77],"d":[7.38,6.42,-6.77],"m":0,"cx":[[0.0,0.0,0.0,0.0],[1.0,1.0,0.0,0.0]],"cz":[[0.1989,-0.0038,0.0,0.0],[0.7991,0.9981,0.0,0.0]]},"32":{"p":[-1.14,-0.47,-4.5,-1.14,-0.47,4.5,-1.34,2.24,-4.5,-1.34,2.24,4.5],"d":[2.65,0.48,0.01],"m":0,"cx":[[0.0,0.0,0.0,0.0],[1.0,1.0,0.0,0.0]],"cz":[[0.1996,0.0019,0.0,0.0],[0.799,0.9981,0.0,0.0]]},"33":{"p":[5.66,1.29,-0.76,5.66,1.42,1.59,0.0,0.15,-0.76,0.0,0.272,1.59],"d":[6.39,4.43,0.43],"m":0,"cx":[[0.0,0.0,0.0,0.0],[1.0,1.0,0.0,0.0]],"cz":[[0.0,0.0,0.0,0.0],[1.0,1.0,0.0,0.0]]},"34":{"p":[3.09,-0.7,-0.5,3.09,-0.7,1.53,-2.112,0.425,-0.5,-2.112,0.425,1.53],"d":[-0.36,1.2,0.41],"m":0,"cx":[[0.0,0.0,0.0,0.0],[1.0,1.0,0.0,0.0]],"cz":[[0.0,0.0,0.0,0.0],[1.0,1.0,0.0,0.0]]},"35":{"p":[-0.09,0.0,-4.0,-0.09,0.0,4.0,-0.2,0.0,-4.0,-0.2,0.0,4.0],"d":[12.24,7.0,0.0],"m":0,"cx":[[0.0,0.0,0.0,0.0],[1.0,1.0,0.0,0.0]],"cz":[[0.1517,0.0,0.0,0.0],[0.849,0.9981,0.0,0.0]]},"36":{"p":[-1.98,0.0,-4.0,-1.98,0.0,4.0,-2.014,0.0,-4.0,-2.014,0.0,4.0],"d":[0.02,0.0,-1.45],"m":0,"cx":[[0.0,0.0,0.0,0.0],[1.0,1.0,0.0,0.0]],"cz":[[0.1504,0.0,0.0,0.0],[0.8503,0.9962,0.0,0.0]]},"37":{"p":[7.5,0.0,0.0,7.5,0.0,17.5,-7.5,0.0,0.0,-7.5,0.0,17.5],"d":[0.0,1.77,-23.56],"m":0,"cx":[[0.04,0.0,1.0,1.0],[1.0,0.96,1.0,1.0]],"cz":[[0.0,0.0,2.0088,2.0088],[0.4978,1.0,2.0088,2.0088]]},"38":{"p":[7.5,0.0,1.0,7.5,0.0,1.5,-7.5,0.0,1.0,-7.5,0.0,1.5],"d":[0.0,1.38,-2.48],"m":0,"cx":[[0.0,0.0,1.0,1.0],[1.0,1.0,1.0,1.0]],"cz":[[0.0,0.0,1.0,1.0],[1.0,1.0,1.0,1.0]]},"39":{"p":[7.0,0.0,0.0,7.0,0.0,17.5,-7.0,0.0,0.0,-7.0,0.0,17.5],"d":[0.0,7.75,-37.19],"m":0,"cx":[[0.04,0.0,1.0,1.0],[1.0,0.96,1.0,1.0]],"cz":[[0.0,0.0,2.0,2.0],[0.5,1.0,2.0,2.0]]},"40":{"p":[0.1,0.0,1.0,0.1,0.0,1.5,-0.1,0.0,1.0,-0.1,0.0,1.5],"d":[0.0,0.6,-2.457],"m":0,"cx":[[0.0,0.0,1.0,1.0],[1.0,1.0,1.0,1.0]],"cz":[[0.0,0.0,1.0,1.0],[1.0,1.0,1.0,1.0]]},"41":{"p":[0.2,0.0,4.25,0.2,0.0,4.6,-0.2,0.0,4.25,-0.2,0.0,4.6],"d":[0.0,4.06,-25.06],"m":0,"cx":[[0.0,0.0,1.0,1.0],[1.0,1.0,1.0,1.0]],"cz":[[0.0,0.0,1.0,1.0],[1.0,1.0,1.0,1.0]]},"42":{"p":[0.2,0.0,-0.5,0.2,0.0,0.0,-0.2,0.0,-0.5,-0.2,0.0,0.0],"d":[0.0,1.38,-1.76],"m":0,"cx":[[0.0,0.0,1.0,1.0],[1.0,1.0,1.0,1.0]],"cz":[[0.0,0.0,1.0,1.0],[1.0,1.0,1.0,1.0]]},"43":{"p":[-0.09,0.0,-6.0,-0.09,0.0,-2.5,-0.2,0.0,-6.0,-0.2,0.0,-2.5],"d":[15.15,4.55,4.24],"m":0,"cx":[[0.0,0.0,0.0,0.0],[1.0,1.0,0.0,0.0]],"cz":[[0.0,0.0,0.0,0.0],[1.0,1.0,0.0,0.0]]},"44":{"p":[-1.98,0.0,-6.47,-1.98,0.0,-2.7,-2.014,0.0,-6.47,-2.014,0.0,-2.7],"d":[-0.36,1.45,4.6],"m":0,"cx":[[0.0,0.0,0.0,0.0],[1.0,1.0,0.0,0.0]],"cz":[[0.0,0.0,0.0,0.0],[1.0,1.0,0.0,0.0]]},"47":{"p":[5.0,0.0,3.5,5.0,0.0,5.52,-5.0,0.0,3.5,-5.0,0.0,5.52],"d":[0.0,6.65,-25.79],"m":0,"cx":[[0.0,0.0,0.0,0.0],[1.0,1.0,0.0,0.0]],"cz":[[0.0,0.0,0.0,0.0],[1.0,1.0,0.0,0.0]]},"48":{"p":[3.0,0.0,-0.5,3.0,0.0,0.0,-3.0,0.0,-0.5,-3.0,0.0,0.0],"d":[0.0,0.56,4.5],"m":0,"cx":[[0.0,0.0,0.0,0.0],[1.0,1.0,0.0,0.0]],"cz":[[0.0,0.0,0.0,0.0],[1.0,1.0,0.0,0.0]]},"51":{"p":[6.0,0.0,4.25,6.0,0.0,6.86,-6.0,0.0,4.25,-6.0,0.0,6.86],"d":[0.0,2.03,-25.55],"m":1,"cx":[[0.0,0.0,0.0,0.0],[1.0,1.0,0.0,0.0]],"cz":[[0.0,0.0,0.0,0.0],[1.0,1.0,0.0,0.0]]},"52":{"p":[6.0,0.0,-0.5,6.0,0.0,0.0,-6.0,0.0,-0.5,-6.0,0.0,0.0],"d":[0.0,1.48,0.08],"m":1,"cx":[[0.0,0.0,0.0,0.0],[1.0,1.0,0.0,0.0]],"cz":[[0.0,0.0,0.0,0.0],[1.0,1.0,0.0,0.0]]},"53":{"p":[5.0,0.0,3.5,5.0,0.0,5.52,-5.0,0.0,3.5,-5.0,0.0,5.52],"d":[0.0,6.18,-15.23],"m":0,"cx":[[0.0,0.0,0.0,0.0],[1.0,1.0,0.0,0.0]],"cz":[[0.0,0.0,0.0,0.0],[1.0,1.0,0.0,0.0]]},"54":{"p":[3.0,0.0,-0.5,3.0,0.0,0.0,-3.0,0.0,-0.5,-3.0,0.0,0.0],"d":[0.0,0.56,3.25],"m":0,"cx":[[0.0,0.0,0.0,0.0],[1.0,1.0,0.0,0.0]],"cz":[[0.0,0.0,0.0,0.0],[1.0,1.0,0.0,0.0]]},"55":{"p":[-0.09,0.0,-6.5,-0.09,0.0,6.5,-0.2,0.0,-6.5,-0.2,0.0,6.5],"d":[16.96,8.89,0.0],"m":0,"cx":[[0.22,0.0,0.0,0.0],[0.78,1.0,0.0,0.0]],"cz":[[0.22,0.0,0.0,0.0],[0.78,1.0,0.0,0.0]]},"56":{"p":[-1.98,2.27,-7.0,-1.98,2.27,7.0,-2.014,0.0,-7.0,-2.014,0.0,7.0],"d":[-0.36,0.0,0.0],"m":0,"cx":[[0.22,0.0,0.0,0.0],[0.78,1.0,0.0,0.0]],"cz":[[0.22,0.0,0.0,0.0],[0.78,1.0,0.0,0.0]]},"57":{"p":[-0.02,0.0,-4.0,-0.02,0.0,-0.452,-0.1,0.0,-4.0,-0.1,0.0,-0.452],"d":[13.7,6.45,-2.29],"m":1,"cx":[[0.0,0.0,0.0,0.0],[1.0,1.0,0.0,0.0]],"cz":[[0.0,0.0,0.0,0.0],[1.0,1.0,0.0,0.0]]},"58":{"p":[-4.32,1.89,2.5,-4.32,1.89,6.68,-4.42,0.0,2.5,-4.42,0.0,6.68],"d":[4.86,0.92,-8.88],"m":1,"cx":[[0.0,0.0,0.0,0.0],[1.0,1.0,0.0,0.0]],"cz":[[0.0,0.0,0.0,0.0],[1.0,1.0,0.0,0.0]]},"45":{"p":[0.59,0.0,-10.26,0.59,0.0,-8.81,-1.07,0.0,-10.26,-1.07,0.0,-8.81],"d":[-2.75,0.974,22.35],"m":0,"cx":[[0.0,0.0,1.0,1.0],[1.0,1.0,1.0,1.0]],"cz":[[0.0,0.0,1.0,1.0],[1.0,1.0,1.0,1.0]]},"46":{"p":[0.05,0.0,-6.0,0.05,0.0,-4.75,-0.608,0.0,-6.0,-0.608,0.0,-4.75],"d":[-1.11,0.87,12.21],"m":0,"cx":[[0.0,0.0,1.0,1.0],[1.0,1.0,1.0,1.0]],"cz":[[0.0,0.0,1.0,1.0],[1.0,1.0,1.0,1.0]]},"59":{"p":[0.589,0.49,-33.21,0.589,0.0,-4.75,-0.608,0.49,-33.21,-0.608,0.0,-4.75],"d":[-5.02,1.15,25.69],"m":0,"cx":[[0.0,0.0,1.0,1.0],[1.0,1.0,1.0,1.0]],"cz":[[0.0,0.0,1.0,1.0],[1.0,1.0,1.0,1.0]]},"60":{"p":[1.42,0.0,-15.07,1.42,0.0,-8.81,-2.0,0.0,-15.07,-2.0,0.0,-8.81],"d":[-2.74,1.03,21.71],"m":0,"cx":[[0.0,0.0,1.0,1.0],[1.0,1.0,1.0,1.0]],"cz":[[0.0,0.0,1.0,1.0],[1.0,1.0,1.0,1.0]]},"61":{"p":[0.05,0.0,-6.0,0.05,0.0,-4.75,-0.608,0.0,-6.0,-0.608,0.0,-4.75],"d":[-1.11,0.87,13.42],"m":0,"cx":[[0.0,0.0,1.0,1.0],[1.0,1.0,1.0,1.0]],"cz":[[0.0,0.0,1.0,1.0],[1.0,1.0,1.0,1.0]]},"62":{"p":[0.59,0.0,-10.26,0.59,0.0,-8.81,-1.07,0.0,-10.26,-1.07,0.0,-8.81],"d":[-2.75,0.974,22.35],"m":0,"cx":[[0.0,0.0,1.0,1.0],[1.0,1.0,1.0,1.0]],"cz":[[0.0,0.0,1.0,1.0],[1.0,1.0,1.0,1.0]]},"63":{"p":[-0.09,0.0,-6.5,-0.09,0.0,6.5,-0.2,0.0,-6.5,-0.2,0.0,6.5],"d":[16.96,8.89,0.0],"m":0,"cx":[[0.0,0.0,0.0,0.0],[1.0,1.0,0.0,0.0]],"cz":[[0.0,0.0,0.0,0.0],[1.0,1.0,0.0,0.0]]},"64":{"p":[-1.98,0.0,-7.0,-1.98,0.0,7.0,-2.014,0.0,-7.0,-2.014,0.0,7.0],"d":[-0.36,0.0,0.0],"m":0,"cx":[[0.0,0.0,0.0,0.0],[1.0,1.0,0.0,0.0]],"cz":[[0.0,0.0,0.0,0.0],[1.0,1.0,0.0,0.0]]},"65":{"p":[2.28,0.0,3.5,2.28,0.0,5.52,-3.0,0.0,3.5,-3.0,0.0,5.52],"d":[0.0,6.65,-24.65],"m":0,"cx":[[0.0,0.0,1.0,1.0],[1.0,1.0,1.0,1.0]],"cz":[[0.0,0.0,1.0,1.0],[1.0,1.0,1.0,1.0]]},"66":{"p":[2.0,0.0,-0.5,2.0,0.0,0.0,-2.0,0.0,-0.5,-2.0,0.0,0.0],"d":[0.0,0.56,4.5],"m":0,"cx":[[0.0,0.0,1.0,1.0],[1.0,1.0,1.0,1.0]],"cz":[[0.0,0.0,1.0,1.0],[1.0,1.0,1.0,1.0]]},"67":{"p":[1.0,0.0,3.5,1.0,0.0,5.52,-1.0,0.0,3.5,-1.0,0.0,5.52],"d":[-1.2,4.18,-16.35],"m":0,"cx":[[0.0,0.0,0.0,0.0],[1.0,1.0,0.0,0.0]],"cz":[[0.0,0.0,0.0,0.0],[1.0,1.0,0.0,0.0]]},"68":{"p":[2.0,0.0,-0.5,2.0,0.0,0.0,-2.0,0.0,-0.5,-2.0,0.0,0.0],"d":[-0.73,1.8,1.84],"m":0,"cx":[[0.0,0.0,0.0,0.0],[1.0,1.0,0.0,0.0]],"cz":[[0.0,0.0,0.0,0.0],[1.0,1.0,0.0,0.0]]},"69":{"p":[2.83,0.0,-5.56,2.83,0.0,-3.23,1.85,0.0,-5.56,1.85,0.0,-3.23],"d":[5.16,2.959,-10.05],"m":0,"cx":[[0.0,0.0,0.0,0.0],[1.0,1.0,0.0,0.0]],"cz":[[0.0,0.0,0.0,0.0],[1.0,1.0,0.0,0.0]]},"70":{"p":[-0.01,0.0,3.26,-0.01,0.0,5.1,-1.85,0.0,3.26,-1.85,0.0,5.1],"d":[-1.62,0.49,-5.76],"m":0,"cx":[[0.0,0.0,0.0,0.0],[1.0,1.0,0.0,0.0]],"cz":[[0.0,0.0,0.0,0.0],[1.0,1.0,0.0,0.0]]},"71":{"p":[-0.042,0.0,-1.159,-0.042,0.0,-0.06,-0.41,0.0,-1.159,-0.41,0.0,-0.06],"d":[10.96,3.13,-0.73],"m":0,"cx":[[0.0,0.0,0.0,0.0],[1.0,1.0,0.0,0.0]],"cz":[[0.0,0.0,0.0,0.0],[1.0,1.0,0.0,0.0]]},"72":{"p":[-1.36,0.0,3.98,-1.36,0.0,7.11,-2.1,0.0,3.98,-2.1,0.0,7.11],"d":[2.7,1.52,-8.64],"m":0,"cx":[[0.0,0.0,0.0,0.0],[1.0,1.0,0.0,0.0]],"cz":[[0.0,0.0,0.0,0.0],[1.0,1.0,0.0,0.0]]},"73":{"p":[0.05,0.0,-6.0,0.05,0.0,-4.75,-0.608,0.0,-6.0,-0.608,0.0,-4.75],"d":[-3.455,1.92,13.41],"m":0,"cx":[[0.0,0.0,0.0,0.0],[1.0,1.0,0.0,0.0]],"cz":[[0.0,0.0,0.0,0.0],[1.0,1.0,0.0,0.0]]},"74":{"p":[-0.11,0.0,-9.43,-0.11,0.0,-7.04,-1.93,0.0,-9.43,-1.93,0.0,-7.04],"d":[-1.59,0.868,21.93],"m":0,"cx":[[0.0,0.0,0.0,0.0],[1.0,1.0,0.0,0.0]],"cz":[[0.0,0.0,0.0,0.0],[1.0,1.0,0.0,0.0]]},"75":{"p":[0.05,0.0,-6.0,0.05,0.0,-4.75,-0.608,0.0,-6.0,-0.608,0.0,-4.75],"d":[-3.455,1.72,11.67],"m":0,"cx":[[0.0,0.0,0.0,0.0],[1.0,1.0,0.0,0.0]],"cz":[[0.0,0.0,0.0,0.0],[1.0,1.0,0.0,0.0]]},"76":{"p":[-0.11,0.0,-9.43,-0.11,0.0,-7.04,-1.93,0.0,-9.43,-1.93,0.0,-7.04],"d":[-1.59,0.868,21.93],"m":0,"cx":[[0.0,0.0,0.0,0.0],[1.0,1.0,0.0,0.0]],"cz":[[0.0,0.0,0.0,0.0],[1.0,1.0,0.0,0.0]]},"77":{"p":[0.76,0.0,-32.28,0.05,0.0,-2.16,-0.608,0.0,-32.28,-0.608,0.0,-2.16],"d":[2.9,0.76,16.92],"m":0,"cx":[[0.0,0.0,1.0,1.0],[1.0,1.0,1.0,1.0]],"cz":[[0.0,0.0,1.0,1.0],[1.0,1.0,1.0,1.0]]},"78":{"p":[-0.11,0.0,-36.35,-0.11,0.0,-5.97,-1.93,0.0,-36.35,-1.93,0.0,-5.97],"d":[-1.59,1.12,22.38],"m":0,"cx":[[0.0,0.0,1.0,1.0],[1.0,1.0,1.0,1.0]],"cz":[[0.0,0.0,1.0,1.0],[1.0,1.0,1.0,1.0]]},"79":{"p":[-2.83,0.0,-4.34,-2.83,0.0,8.41,-17.2,0.0,-4.34,-17.2,0.0,8.41],"d":[18.93,3.6,-10.54],"m":1,"cx":[[0.0,0.0,0.0,0.0],[1.0,1.0,0.0,0.0]],"cz":[[0.0,0.0,0.0,0.0],[1.0,1.0,0.0,0.0]]},"80":{"p":[9.43,0.0,-11.68,9.43,0.0,5.79,-5.6,0.42,-11.68,-5.6,0.42,5.79],"d":[-1.94,1.2,-5.83],"m":1,"cx":[[0.0,0.0,1.0,1.0],[1.0,1.0,1.0,1.0]],"cz":[[0.0,0.0,1.0,1.0],[1.0,1.0,1.0,1.0]]},"81":{"p":[-0.02,0.0,-4.0,-0.02,0.0,-0.452,-0.1,0.0,-4.0,-0.1,0.0,-0.452],"d":[13.7,6.45,2.64],"m":0,"cx":[[0.0,0.0,0.0,0.0],[1.0,1.0,0.0,0.0]],"cz":[[0.0,0.0,0.0,0.0],[1.0,1.0,0.0,0.0]]},"82":{"p":[-4.32,0.0,2.5,-4.32,0.0,6.68,-4.42,0.0,2.5,-4.42,0.0,6.68],"d":[4.86,0.92,-2.81],"m":0,"cx":[[0.0,0.0,0.0,0.0],[1.0,1.0,0.0,0.0]],"cz":[[0.0,0.0,0.0,0.0],[1.0,1.0,0.0,0.0]]},"83":{"p":[-0.02,0.0,-4.0,-0.02,0.0,-2.91,-0.1,0.0,-4.0,-0.1,0.0,-2.91],"d":[12.89,6.02,0.1],"m":0,"cx":[[0.0,0.0,0.0,0.0],[1.0,1.0,0.0,0.0]],"cz":[[0.0,0.0,0.0,0.0],[1.0,1.0,0.0,0.0]]},"84":{"p":[-4.32,0.0,2.5,-4.32,0.0,3.75,-4.42,0.0,2.5,-4.42,0.0,3.75],"d":[4.86,0.12,-6.56],"m":0,"cx":[[0.0,0.0,0.0,0.0],[1.0,1.0,0.0,0.0]],"cz":[[0.0,0.0,0.0,0.0],[1.0,1.0,0.0,0.0]]},"85":{"p":[-0.02,0.0,-4.0,-0.02,0.0,-2.91,-0.1,0.0,-4.0,-0.1,0.0,-2.91],"d":[13.7,6.45,0.38],"m":0,"cx":[[0.0,0.0,0.0,0.0],[1.0,1.0,0.0,0.0]],"cz":[[0.0,0.0,0.0,0.0],[1.0,1.0,0.0,0.0]]},"86":{"p":[-4.32,0.0,2.5,-4.32,0.0,3.75,-4.42,0.0,2.5,-4.42,0.0,3.75],"d":[4.86,0.38,-6.2],"m":0,"cx":[[0.0,0.0,0.0,0.0],[1.0,1.0,0.0,0.0]],"cz":[[0.0,0.0,0.0,0.0],[1.0,1.0,0.0,0.0]]},"87":{"p":[-0.02,0.0,-11.74,-0.02,0.0,-4.19,-0.1,0.0,-11.74,-0.1,0.0,-4.19],"d":[4.8,2.02,-8.41],"m":0,"cx":[[0.0,0.0,0.0,0.0],[1.0,1.0,0.0,0.0]],"cz":[[0.0,0.0,0.0,0.0],[0.5,1.0,0.0,0.0]]},"88":{"p":[-4.32,0.0,5.8,-4.32,0.0,6.68,-4.42,0.0,5.8,-4.42,0.0,6.68],"d":[5.35,0.48,-8.88],"m":0,"cx":[[0.0,0.0,0.0,0.0],[1.0,1.0,0.0,0.0]],"cz":[[0.0,0.0,0.0,0.0],[1.0,1.0,0.0,0.0]]},"89":{"p":[-0.02,0.0,-6.05,-0.02,0.0,-4.19,-0.1,0.0,-6.05,-0.1,0.0,-4.19],"d":[3.392,1.72,-3.7],"m":0,"cx":[[0.0,0.0,0.0,0.0],[1.0,1.0,0.0,0.0]],"cz":[[0.0,0.0,0.0,0.0],[1.0,1.0,0.0,0.0]]},"90":{"p":[-4.32,0.0,5.8,-4.32,0.0,6.68,-4.42,0.0,5.8,-4.42,0.0,6.68],"d":[7.65,1.1,-19.57],"m":0,"cx":[[0.0,0.0,0.0,0.0],[1.0,1.0,0.0,0.0]],"cz":[[0.0,0.0,0.0,0.0],[1.0,1.0,0.0,0.0]]}},"blend":{"1":[[0.0,0.0,0.0,0.0],[0.3016,0.4017,2.5173,2.5173],[1.0,1.0,0.0,0.0]],"2":[[0.0,0.0,0.0,0.0],[1.0,1.0,0.0,0.0]],"3":[[0.0,0.0,4.3166,4.3166],[0.4647,0.9273,0.6588,0.6588],[1.002,1.0,-0.2578,-0.2578]]},"rules":[{"id":1,"g":[1,0],"c":[[5,0]],"lens":[2],"rect":[200,0,700,2000],"kf":[8,4],"dev":0},{"id":2,"g":[1,0],"c":[[5,0]],"lens":[2],"rect":[200,-2000,700,0],"kf":[8,4],"dev":0},{"id":3,"g":[1,0],"c":[[5,0]],"lens":[12],"rect":[-700,0,-200,2000],"kf":[8,4],"dev":0},{"id":4,"g":[1,0],"c":[[5,0]],"lens":[12],"rect":[-700,-2000,-200,0],"kf":[8,4],"dev":0},{"id":5,"g":[1,0],"c":[[5,0]],"lens":[4],"rect":[-200,0,200,2000],"kf":[8,4],"dev":0},{"id":6,"g":[1,0],"c":[[5,0]],"lens":[4],"rect":[-200,-2000,200,0],"kf":[8,4],"dev":0},{"id":7,"g":[1,1],"c":[[4,0]],"lens":[1],"kf":[8,15],"dev":0},{"id":8,"g":[1,1],"c":[[4,1]],"lens":[1],"kf":[8,15],"dev":0},{"id":17,"g":[2,0],"c":[[9,2],[11,2]],"lens":[1],"kf":[12,3],"dev":5},{"id":18,"g":[2,0],"c":[[9,4],[11,2]],"lens":[1],"kf":[12,3],"dev":1},{"id":19,"g":[2,0],"c":[[9,4]],"lens":[8],"kf":[12,3],"dev":1},{"id":20,"g":[2,0],"c":[[9,5],[11,3]],"lens":[1],"kf":[12,3],"dev":1},{"id":21,"g":[2,0],"c":[[9,5],[11,2]],"lens":[8],"kf":[12,3],"dev":1},{"id":23,"g":[2,0],"c":[[9,5],[11,1]],"lens":[8],"kf":[8,4],"dev":0},{"id":24,"g":[2,0],"c":[[9,3],[11,2]],"lens":[1],"kf":[12,3],"dev":5},{"id":25,"g":[2,0],"c":[[9,3],[10,5]],"lens":[1],"kf":[12,3],"dev":1},{"id":26,"g":[4,0],"c":[[13,6],[16,2],[17,5],[21,6],[23,1]],"lens":[17]},{"id":27,"g":[4,0],"c":[[13,6],[16,2],[17,2],[21,6],[23,1]],"lens":[30]},{"id":28,"g":[4,0],"c":[[14,6],[16,2],[18,2],[21,6],[23,1]],"lens":[18]},{"id":29,"g":[4,0],"c":[[25,0],[9,3],[21,6],[16,1],[23,1],[24,1],[26,0]],"lens":[42],"off":1},{"id":30,"g":[4,0],"c":[[25,0],[9,3],[21,6],[16,1],[23,1],[24,1],[26,1]],"lens":[15],"off":1},{"id":31,"g":[4,0],"c":[[25,0],[9,3],[21,6],[16,1],[23,1],[24,0]],"lens":[42],"off":1},{"id":32,"g":[4,0],"c":[[25,0],[9,3],[16,2],[22,11012111]],"lens":[42],"off":1},{"id":33,"g":[4,0],"c":[[25,0],[9,3],[16,2],[22,11034111]],"lens":[42],"off":1},{"id":34,"g":[4,0],"c":[[25,0],[9,3],[16,2],[22,11054111]],"lens":[42],"off":1},{"id":35,"g":[4,0],"c":[[25,0],[9,3],[16,2],[22,11094111]],"lens":[42],"off":1},{"id":36,"g":[4,0],"c":[[25,0],[9,3],[16,2],[22,11104111],[24,0]],"lens":[42],"off":1},{"id":37,"g":[4,0],"c":[[25,0],[9,3],[16,2],[22,11112111],[24,0]],"lens":[42],"off":1},{"id":38,"g":[4,0],"c":[[25,0],[9,3],[16,2],[22,11112121],[24,0]],"lens":[42],"off":1},{"id":39,"g":[4,0],"c":[[25,0],[9,3],[16,2],[22,11115511],[24,0]],"lens":[42],"off":1},{"id":40,"g":[4,0],"c":[[25,0],[9,3],[16,2],[22,11394111]],"lens":[42],"off":1},{"id":41,"g":[4,0],"c":[[25,0],[9,3],[16,2],[22,12012111]],"lens":[42],"off":1},{"id":42,"g":[4,0],"c":[[25,0],[9,3],[16,2],[22,12044111]],"lens":[42],"off":1},{"id":43,"g":[4,0],"c":[[25,0],[9,3],[16,2],[22,12164111]],"lens":[42],"off":1},{"id":44,"g":[4,0],"c":[[25,0],[9,3],[16,2],[22,13012111],[24,0]],"lens":[42],"off":1},{"id":45,"g":[4,0],"c":[[25,0],[9,3],[16,2],[22,13054111]],"lens":[42],"off":1},{"id":46,"g":[4,0],"c":[[25,0],[9,3],[16,2],[22,13114111],[24,0]],"lens":[42],"off":1},{"id":47,"g":[4,0],"c":[[25,0],[9,3],[16,2],[22,13312111],[24,0]],"lens":[42],"off":1},{"id":48,"g":[4,0],"c":[[25,0],[9,3],[16,2],[22,15034111]],"lens":[42],"off":1},{"id":49,"g":[4,0],"c":[[25,0],[9,3],[16,2],[22,15072111],[24,0]],"lens":[42],"off":1},{"id":50,"g":[4,0],"c":[[25,0],[9,3],[16,2],[22,15274111]],"lens":[42],"off":1},{"id":51,"g":[4,0],"c":[[25,0],[9,3],[16,2],[22,16084111]],"lens":[42],"off":1},{"id":52,"g":[4,0],"c":[[25,0],[9,3],[16,2],[22,16014111]],"lens":[42],"off":1},{"id":53,"g":[4,0],"c":[[25,0],[9,3],[16,2],[22,16044111]],"lens":[42],"off":1},{"id":54,"g":[4,0],"c":[[25,0],[9,3],[16,2],[22,16052111],[24,0]],"lens":[42],"off":1},{"id":55,"g":[4,0],"c":[[25,0],[9,3],[16,2],[22,17022111],[24,0]],"lens":[42],"off":1},{"id":56,"g":[4,0],"c":[[25,0],[9,3],[16,2],[22,17034111]],"lens":[42],"off":1},{"id":57,"g":[4,0],"c":[[25,0],[9,3],[16,2],[22,17044111]],"lens":[42],"off":1},{"id":58,"g":[4,0],"c":[[25,0],[9,3],[16,2],[22,22014101]],"lens":[42],"off":1},{"id":59,"g":[4,0],"c":[[25,0],[9,3],[16,2],[22,27044111]],"lens":[42],"off":1},{"id":60,"g":[4,0],"c":[[25,0],[9,3],[16,2],[22,27054111]],"lens":[42],"off":1},{"id":61,"g":[4,0],"c":[[25,0],[9,3],[16,2],[22,27104111]],"lens":[42],"off":1},{"id":62,"g":[4,0],"c":[[25,0],[9,3],[16,2],[22,27114111]],"lens":[42],"off":1},{"id":63,"g":[4,0],"c":[[25,0],[9,3],[16,2],[22,26054111]],"lens":[42],"off":1},{"id":64,"g":[4,0],"c":[[25,0],[9,3],[16,2],[22,50014111]],"lens":[42],"off":1},{"id":65,"g":[4,0],"c":[[25,0],[9,3],[16,2],[22,50034111]],"lens":[42],"off":1},{"id":66,"g":[4,0],"c":[[25,0],[9,3],[16,2],[22,52014111]],"lens":[42],"off":1},{"id":67,"g":[4,0],"c":[[25,0],[9,3],[16,2],[22,52024111]],"lens":[42],"off":1},{"id":68,"g":[4,0],"c":[[25,0],[9,3],[16,2],[22,25104111]],"lens":[42],"off":1},{"id":69,"g":[4,0],"c":[[25,0],[9,3],[16,2],[22,53014111]],"lens":[42],"off":1},{"id":70,"g":[4,0],"c":[[25,0],[9,3],[16,2],[22,54014111]],"lens":[42],"off":1},{"id":71,"g":[4,0],"c":[[25,0],[9,3],[16,2],[22,55034111]],"lens":[42],"off":1},{"id":72,"g":[4,0],"c":[[25,0],[9,3],[16,2],[22,55044111]],"lens":[42],"off":1},{"id":73,"g":[4,0],"c":[[9,3],[16,1],[24,1],[26,1]],"lens":[15]},{"id":74,"g":[4,0],"c":[[4,3],[9,3],[7,0],[15,0],[16,1]],"lens":[7,9,14],"rate":3333},{"id":75,"g":[4,0],"c":[[4,4],[9,3],[7,0],[15,0],[16,1]],"lens":[7,9,14],"rate":3333},{"id":76,"g":[4,0],"c":[[4,5],[9,3],[7,0],[15,0],[16,1]],"lens":[7,9,14],"rate":3333},{"id":77,"g":[4,0],"c":[[4,6],[9,3],[7,0],[15,0],[16,1]],"lens":[7,9,14],"rate":3333},{"id":78,"g":[4,0],"c":[[4,3],[9,3],[7,0],[15,0],[16,2],[24,0]],"lens":[7,9,14],"rate":3333},{"id":79,"g":[4,0],"c":[[4,4],[9,3],[7,0],[15,0],[16,2],[24,0]],"lens":[7,9,14],"rate":3333},{"id":80,"g":[4,0],"c":[[4,5],[9,3],[7,0],[15,0],[16,2],[24,0]],"lens":[7,9,14],"rate":3333},{"id":81,"g":[4,0],"c":[[4,6],[9,3],[7,0],[15,0],[16,2],[24,0]],"lens":[7,9,14],"rate":3333},{"id":82,"g":[4,0],"c":[[4,3],[9,3],[7,0],[15,3],[16,1]],"lens":[9,14],"rate":4000},{"id":83,"g":[4,0],"c":[[4,4],[9,3],[7,0],[15,3],[16,1]],"lens":[9,14],"rate":4000},{"id":84,"g":[4,0],"c":[[4,5],[9,3],[7,0],[15,3],[16,1]],"lens":[9,14],"rate":4000},{"id":85,"g":[4,0],"c":[[4,6],[9,3],[7,0],[15,3],[16,1]],"lens":[9,14],"rate":4000},{"id":86,"g":[4,0],"c":[[4,3],[9,3],[7,0],[15,3],[16,2],[24,0]],"lens":[9,14],"rate":4000},{"id":87,"g":[4,0],"c":[[4,4],[9,3],[7,0],[15,3],[16,2],[24,0]],"lens":[9,14],"rate":4000},{"id":88,"g":[4,0],"c":[[4,5],[9,3],[7,0],[15,3],[16,2],[24,0]],"lens":[9,14],"rate":4000},{"id":89,"g":[4,0],"c":[[4,6],[9,3],[7,0],[15,3],[16,2],[24,0]],"lens":[9,14],"rate":4000},{"id":90,"g":[4,0],"c":[[4,3],[9,3],[7,0],[16,1]],"lens":[7,9,14,24],"rate":2000},{"id":91,"g":[4,0],"c":[[4,4],[9,3],[7,0],[16,1]],"lens":[7,9,14,24],"rate":2000},{"id":92,"g":[4,0],"c":[[4,5],[9,3],[7,0],[16,1]],"lens":[7,9,14,24],"rate":2000},{"id":93,"g":[4,0],"c":[[4,6],[9,3],[7,0],[16,1]],"lens":[7,9,14,24],"rate":2000},{"id":94,"g":[4,0],"c":[[4,3],[9,3],[7,0],[16,2],[24,0]],"lens":[7,9,14,6],"rate":2000},{"id":95,"g":[4,0],"c":[[4,4],[9,3],[7,0],[16,2],[24,0]],"lens":[7,9,14,6],"rate":2000},{"id":96,"g":[4,0],"c":[[4,5],[9,3],[7,0],[16,2],[24,0]],"lens":[7,9,14,6],"rate":2000},{"id":97,"g":[4,0],"c":[[4,6],[9,3],[7,0],[16,2],[24,0]],"lens":[7,9,14,6],"rate":2000},{"id":98,"g":[5,0],"c":[[4,0]],"lens":[-1],"kf":[8,3],"dev":-8,"rate":10000},{"id":99,"g":[6,0],"c":[],"lens":[22]}],"fx":[{"id":1,"trig":0,"c":[[1,1],[2,2],[3,4],[7,6],[5,0],[9,0]],"sub":"NormalSpike","ts":0.08,"dur":0.9,"amp":2.0,"freq":1.6,"post":1},{"id":2,"trig":0,"c":[[1,1],[2,2],[3,4],[7,6],[5,0],[9,0]],"sub":"CrosscourtSpike","ts":0.08,"dur":0.9,"amp":2.0,"freq":1.6,"post":1},{"id":3,"trig":0,"c":[[1,1],[2,2],[3,4],[7,6],[5,0],[9,0]],"sub":"FastSpike","ts":0.08,"dur":0.9,"amp":2.0,"freq":1.6,"post":1},{"id":4,"trig":0,"c":[[1,1],[2,2],[3,4],[7,6],[5,0],[9,0]],"sub":"TipSpike","ts":0.08,"dur":0.9,"amp":1.0,"freq":1.2,"post":0},{"id":5,"trig":0,"c":[[1,1],[2,2],[3,4],[8,6],[7,1],[9,0]],"sub":"","ts":0.2,"dur":0.4,"amp":1.0,"freq":1.2,"post":0},{"id":6,"trig":0,"c":[[1,1],[2,2],[3,4],[8,5],[7,1],[9,0]],"sub":"","ts":0.2,"dur":0.4,"amp":1.0,"freq":1.2,"post":0},{"id":7,"trig":0,"c":[[1,1],[2,2],[3,4],[8,4],[7,1],[9,0]],"sub":"","ts":0.2,"dur":0.4,"amp":1.0,"freq":1.2,"post":0},{"id":8,"trig":0,"c":[[1,1],[2,2],[7,10],[5,0],[9,0]],"sub":"JumpServe","ts":0.08,"dur":0.9,"amp":2.0,"freq":1.6,"post":1},{"id":9,"trig":0,"c":[[1,1],[2,2],[7,1],[5,0],[9,0]],"sub":"JumpServe","ts":0.2,"dur":0.4,"amp":1.0,"freq":1.2,"post":0},{"id":10,"trig":0,"c":[[1,1],[2,2],[3,3],[7,6],[9,0]],"sub":"","ts":0.2,"dur":0.4,"amp":1.0,"freq":1.2,"post":0},{"id":11,"trig":1,"c":[[1,0],[2,2],[3,4],[7,6],[5,0]],"sub":"NormalSpike","ts":0.08,"dur":0.9,"amp":2.0,"freq":1.6,"post":1},{"id":12,"trig":1,"c":[[1,0],[2,2],[3,4],[7,6],[5,0]],"sub":"CrosscourtSpike","ts":0.08,"dur":0.9,"amp":2.0,"freq":1.6,"post":1},{"id":13,"trig":1,"c":[[1,0],[2,2],[3,4],[7,6],[5,0]],"sub":"FastSpike","ts":0.08,"dur":0.9,"amp":2.0,"freq":1.6,"post":1},{"id":14,"trig":1,"c":[[1,0],[2,2],[3,4],[7,6],[5,0]],"sub":"TipSpike","ts":0.08,"dur":0.9,"amp":1.0,"freq":1.2,"post":0},{"id":15,"trig":1,"c":[[1,0],[2,2],[3,4],[8,6],[7,1]],"sub":"","ts":0.2,"dur":0.4,"amp":1.0,"freq":1.2,"post":0},{"id":16,"trig":1,"c":[[1,0],[2,2],[3,4],[8,5],[7,1]],"sub":"","ts":0.2,"dur":0.4,"amp":1.0,"freq":1.2,"post":0},{"id":17,"trig":1,"c":[[1,0],[2,2],[3,4],[8,4],[7,1]],"sub":"","ts":0.2,"dur":0.4,"amp":1.0,"freq":1.2,"post":0},{"id":18,"trig":1,"c":[[1,0],[2,2],[7,10],[5,0]],"sub":"JumpServe","ts":0.08,"dur":0.9,"amp":2.0,"freq":1.6,"post":1},{"id":19,"trig":1,"c":[[1,0],[2,2],[7,1],[5,0]],"sub":"JumpServe","ts":0.2,"dur":0.4,"amp":1.0,"freq":1.2,"post":0},{"id":20,"trig":1,"c":[[1,0],[2,2],[3,3],[7,6]],"sub":"","ts":0.2,"dur":0.4,"amp":1.0,"freq":1.2,"post":0},{"id":21,"trig":1,"c":[[1,0],[2,1],[6,10],[4,0]],"sub":"JumpServe","ts":0.08,"dur":0.9,"amp":2.0,"freq":1.6,"post":1},{"id":22,"trig":1,"c":[[1,0],[2,1],[6,1],[4,0]],"sub":"JumpServe","ts":0.2,"dur":0.4,"amp":1.0,"freq":1.2,"post":0},{"id":23,"trig":1,"c":[[1,0],[2,4],[6,6],[4,0]],"sub":"NormalSpike","ts":0.08,"dur":0.9,"amp":2.0,"freq":1.6,"post":1},{"id":24,"trig":1,"c":[[1,0],[2,4],[6,6],[4,0]],"sub":"CrosscourtSpike","ts":0.08,"dur":0.9,"amp":2.0,"freq":1.6,"post":1},{"id":25,"trig":1,"c":[[1,0],[2,4],[6,6],[4,0]],"sub":"FastSpike","ts":0.08,"dur":0.9,"amp":2.0,"freq":1.6,"post":1},{"id":26,"trig":1,"c":[[1,0],[2,4],[6,6],[4,0]],"sub":"TipSpike","ts":0.08,"dur":0.9,"amp":1.0,"freq":1.2,"post":0},{"id":27,"trig":1,"c":[[1,0],[2,3],[6,6]],"sub":"","ts":0.2,"dur":0.4,"amp":1.0,"freq":1.2,"post":0},{"id":30,"trig":3,"c":[[2,4],[6,6],[10,10]],"sub":"","ts":0.04,"dur":1.0,"amp":0,"freq":0,"post":0},{"id":31,"trig":3,"c":[[2,4],[6,6],[12,10]],"sub":"","ts":0.04,"dur":1.0,"amp":0,"freq":0,"post":0},{"id":32,"trig":3,"c":[[2,3],[6,6],[10,10]],"sub":"","ts":0.04,"dur":1.0,"amp":0,"freq":0,"post":0},{"id":33,"trig":0,"c":[[1,1],[7,6],[13,1],[2,5],[11,0]],"sub":"","ts":0.08,"dur":0.9,"amp":2.0,"freq":1.6,"post":1},{"id":34,"trig":0,"c":[[1,1],[7,6],[13,1],[2,5],[11,3]],"sub":"","ts":0.12,"dur":0.8,"amp":1.6,"freq":1.2,"post":1},{"id":35,"trig":0,"c":[[1,1],[7,6],[13,1],[2,5],[11,1]],"sub":"","ts":0.2,"dur":0.4,"amp":1.0,"freq":1.2,"post":0}],"runup":{"serve_jump":16,"serve_jfloat":12,"serve":14,"serve_under":2}};
})(this);

// ---- m3d_height.js
// Heights of the players in mm, from the game's table playerlist (field height; the game scales its models by modelScale, which
// is height / 1.77). Written 11.11.2026 from 04b_Konfigtabellen_dekodiert (playerlist.json). Used by play3d.js: each model gets
// its real height instead of one height for all (before, Nishinoya at 159 cm stood as tall as Asahi at 185 cm).
(function (root) {
'use strict';
const HFH = root.HFH = root.HFH || {};
HFH.M3D_HEIGHT = {"1101":1768,"1102":1743,"1103":1847,"1104":1593,"1105":1772,"1106":1754,"1107":1747,"1108":1809,"1109":1806,"1110":1628,"1111":1883,"1112":1795,"1131":1768,"1133":1847,"1134":1593,"1135":1772,"1136":1754,"1139":1806,"1140":1628,"1141":1883,"1142":1795,"1201":1843,"1202":1879,"1203":1840,"1204":1793,"1206":1819,"1207":1710,"1212":1892,"1213":1828,"1216":1788,"1231":1843,"1234":1793,"1246":1788,"1301":1877,"1302":1765,"1303":1630,"1304":1767,"1305":1680,"1306":1783,"1307":1853,"1309":1722,"1311":1943,"1312":1625,"1331":1877,"1333":1630,"1335":1680,"1341":1943,"1401":1760,"1403":1800,"1404":1772,"1405":1750,"1409":1740,"1410":1820,"1412":1640,"1501":1868,"1502":1763,"1503":1743,"1506":1842,"1507":1918,"1508":1752,"1511":1863,"1512":1862,"1513":1641,"1527":1915,"1533":1743,"1536":1842,"1537":1918,"1557":1915,"1601":1895,"1603":1795,"1604":1827,"1605":1877,"1608":1815,"1610":1748,"1612":1883,"1614":1743,"1702":1878,"1703":1815,"1704":1853,"1705":1823,"1707":1788,"1711":1647,"1712":1913,"2001":-2147483648,"2021":-2147483648,"2201":1772,"2202":1859,"2203":1785,"2204":1755,"2205":1862,"2207":1768,"2211":1685,"2510":1890,"2513":1802,"2605":1692,"2606":1904,"2701":1752,"2702":1915,"2704":1847,"2705":1803,"2707":1836,"2710":1857,"2711":1838,"2713":1810,"2714":1852,"2715":1742,"3101":1620,"3102":1620,"3103":1710,"3104":1620,"3105":1710,"3106":1620,"3201":1853,"3202":1782,"3203":1836,"3205":1854,"3206":1800,"3210":1800,"3212":1620,"5001":1628,"5003":1680,"5004":1772,"5005":1767,"5101":1593,"5102":1743,"5103":1918,"5104":1842,"5201":1853,"5202":1823,"5203":1918,"5204":1895,"5205":1748,"5206":1840,"5301":1883,"5302":1877,"5303":1630,"5304":1752,"5305":1857,"5306":1772,"5401":1828,"5402":1915,"5501":1843,"5502":1793,"5503":1895,"5504":1803,"5601":1877,"5602":1836,"5603":1838,"5701":1692,"5702":1904,"5801":1680,"5802":1943,"5901":1628,"5902":1806,"5903":1593,"6001":1877,"6002":1768,"51101":1768,"51102":1743,"51103":1847,"51104":1593,"51105":1772,"51106":1754,"51107":1747,"51108":1809,"51109":1806,"51110":1628,"51111":1883,"51112":1795,"51131":1768,"51133":1847,"51134":1593,"51135":1772,"51136":1754,"51139":1806,"51140":1628,"51141":1883,"51142":1795,"51201":1843,"51202":1879,"51203":1840,"51204":1793,"51206":1819,"51207":1710,"51212":1892,"51213":1828,"51216":1788,"51231":1843,"51234":1793,"51246":1788,"51301":1877,"51302":1765,"51303":1630,"51304":1767,"51305":1680,"51306":1783,"51307":1853,"51309":1722,"51311":1943,"51312":1625,"51331":1877,"51333":1630,"51335":1680,"51341":1943,"51401":1760,"51403":1800,"51404":1772,"51405":1750,"51409":1740,"51410":1820,"51412":1640,"51501":1868,"51502":1763,"51503":1743,"51506":1842,"51507":1918,"51508":1752,"51511":1863,"51512":1862,"51513":1641,"51527":1915,"51533":1743,"51536":1842,"51537":1918,"51557":1915,"51601":1895,"51603":1795,"51604":1827,"51605":1877,"51608":1815,"51610":1748,"51612":1883,"51614":1743,"51702":1878,"51703":1815,"51704":1853,"51705":1823,"51707":1788,"51711":1647,"51712":1913,"52001":-2147483648,"52021":-2147483648,"52201":1772,"52202":1859,"52203":1785,"52204":1755,"52205":1862,"52207":1768,"52211":1685,"52510":1890,"52513":1802,"52605":1692,"52606":1904,"52701":1752,"52702":1915,"52704":1847,"52705":1803,"52707":1836,"52710":1857,"52711":1838,"52713":1810,"52714":1852,"52715":1742,"53101":1620,"53102":1620,"53103":1710,"53104":1620,"53105":1710,"53106":1620,"53201":1853,"53202":1782,"53203":1836,"53205":1854,"53206":1800,"53210":1800,"53212":1620,"55001":1628,"55003":1680,"55004":1772,"55005":1767,"55101":1593,"55102":1743,"55103":1918,"55104":1842,"55201":1853,"55202":1823,"55203":1918,"55204":1895,"55205":1748,"55206":1840,"55301":1883,"55302":1877,"55303":1630,"55304":1752,"55305":1857,"55306":1772,"55401":1828,"55402":1915,"55501":1843,"55502":1793,"55503":1895,"55504":1803,"55601":1877,"55602":1836,"55603":1838,"55701":1692,"55702":1904,"55801":1680,"55802":1943,"55901":1628,"55902":1806,"55903":1593,"56001":1877,"56002":1768};
})(this);

// ---- m3d_kfix.js
/* The game's standard skeleton fitted to each model's own mesh (12.11.2026, tools/models3d/game/kfix.py): per model id
 * [a, b, ax], the rest joints k of models/mNN.json become y' = a y + b, x' = ax x, z' = ax z (in the model's [-1, 1] space).
 * Without it the joints of the small players sat in the neck and on the thighs, those of the tall ones too low. */
(function (root) { 'use strict'; const HFH = root.HFH = root.HFH || {};
HFH.M3D_KFIX = {1101:[0.9822,-0.0219,0.9849],1102:[0.9635,-0.0361,0.9715],1103:[1.0199,0.0225,1.0210],1104:[0.9016,-0.1003,0.9011],1105:[0.9865,-0.0192,0.9875],1106:[0.9705,-0.0313,0.9744],1107:[0.9709,-0.0326,0.9741],1110:[0.9038,-0.1009,0.9028],1111:[1.0567,0.0437,1.0403],1201:[1.0206,0.0167,1.0132],1202:[1.0387,0.0372,1.0369],1203:[1.0100,0.0109,1.0162],1204:[0.9958,-0.0128,1.0019],1207:[0.9505,-0.0534,0.9523],1212:[1.0483,0.0381,1.0447],1213:[1.0112,0.0092,1.0172],1216:[0.9920,-0.0153,0.9948],1301:[1.0305,0.0442,1.0372],1302:[0.9794,-0.0220,0.9845],1303:[0.9003,-0.1049,0.9036],1304:[0.9811,-0.0197,0.9866],1305:[0.9316,-0.0710,0.9338],1306:[0.9883,-0.0128,0.9915],1307:[1.0250,0.0245,1.0191],1309:[0.9497,-0.0465,0.9597],1311:[1.0797,0.0803,1.0712],1312:[0.9041,-0.0988,0.9046],1401:[0.9699,-0.0325,0.9741],1404:[0.9737,-0.0234,0.9814],1405:[0.9639,-0.0301,0.9734],1409:[0.9522,-0.0394,0.9612],1410:[1.0144,0.0079,1.0116],1412:[0.8993,-0.0886,0.9104],1501:[1.0416,0.0357,1.0324],1502:[0.9802,-0.0231,0.9836],1503:[0.9616,-0.0383,0.9752],1506:[1.0264,0.0199,1.0180],1507:[1.0675,0.0647,1.0631],1508:[0.9790,-0.0275,0.9758],1511:[1.0379,0.0317,1.0296],1512:[1.0394,0.0327,1.0294],1513:[0.9136,-0.0924,0.9145],1527:[1.0668,0.0583,1.0590],1601:[1.0438,0.0451,1.0445],1603:[0.9823,-0.0091,0.9914],1604:[1.0166,0.0112,1.0219],1605:[1.0475,0.0439,1.0340],1608:[1.0248,0.0051,0.9944],1610:[0.9706,-0.0279,0.9670],1612:[1.0386,0.0302,1.0388],1614:[0.9726,-0.0353,0.9689],1702:[1.0335,0.0460,1.0358],1703:[1.0094,0.0116,1.0032],1704:[1.0425,0.0346,1.0191],1705:[1.0236,0.0190,0.9981],1707:[0.9934,-0.0073,0.9874],1711:[0.9215,-0.0790,0.9062],1712:[1.0712,0.0663,1.0460],2001:[1.0168,0.0095,1.0122],2021:[0.9487,-0.0584,0.9414],2201:[0.9996,-0.0111,0.9866],2202:[1.0295,0.0335,1.0303],2204:[0.9832,-0.0265,0.9734],2207:[0.9944,-0.0146,0.9867],2211:[0.9484,-0.0609,0.9406],2301:[0.9636,-0.0412,0.9614],2510:[1.0579,0.0572,1.0426],2605:[1.0399,-0.0119,0.9915],2701:[0.9804,-0.0267,0.9762],2702:[1.0796,0.0685,1.0578],2704:[1.0323,0.0280,1.0298],2705:[1.0102,0.0057,0.9947],2707:[1.0362,0.0251,1.0142],2710:[1.0419,0.0323,1.0284],2711:[1.0287,0.0236,1.0147],2714:[1.0414,0.0357,1.0234],2715:[0.9800,-0.0305,0.9688],3101:[0.9018,-0.1010,0.8891],3102:[0.8990,-0.1020,0.8976],3103:[0.9501,-0.0525,0.9466],3104:[0.9029,-0.1019,0.8975],3105:[0.9501,-0.0539,0.9483],3106:[0.9000,-0.1059,0.8995],3201:[1.0288,0.0245,1.0246],3202:[1.0016,-0.0107,0.9923],3203:[1.0236,0.0171,1.0128],3205:[1.0353,0.0223,1.0118],3210:[0.9374,-0.0664,0.9443],3212:[0.9124,-0.1033,0.9040],9000:[1.0318,0.0016,1.0105]};
})(this);

// ---- play3d.js
/* HFH Simulator – 3D view of a match (setting "3D-Modelle" while playing). A small WebGL renderer of its own, no library, so it
 * also works offline. Every character version is built after its own pictures (test, 02.11.2026): the head is the version's head
 * picture, the shirt texture is the chest of its lineup art (number, logo, pattern), sleeve and skin colours are read from the art
 * (m3d_data.js), and the SP versions wear the outfit of their picture. The pictures end at the hips; below that the outfit goes on
 * (shorts with a jersey, long trousers with uniforms and jackets, a robe with yukata and cloaks). One animation per action. */
(function (root) {
'use strict';
const HFH = root.HFH = root.HFH || {};
const P3D = HFH.P3D = {};
const D2R = Math.PI / 180;

// ---------------------------------------------------------------- outfits of the SP versions, after their pictures
// k: cut, sl: sleeves (short, long, none, wide), lo: below the shirt (shorts, pants, trunks, robe), tx: which part of the chest picture
// becomes the shirt when the character holds something in front of it (see chestCanvas); colours that the picture shows
// clearly are written here, everything else comes from the colours read from the picture
const SP = {
  5001: {k: 'jacket', sl: 'long', lo: 'pants', loCol: '#c8b48e'},   // Hinata: light blue denim jacket over a white shirt
  5003: {k: 'jacket', sl: 'long', lo: 'pants', slCol: '#efede8', tx: 'R'},   // Kenma: red varsity jacket with white sleeves, grey hoodie
  5004: {k: 'jacket', sl: 'long', lo: 'pants'},                      // Tanaka: blue denim jacket, light blue hoodie
  5005: {k: 'jacket', sl: 'long', lo: 'pants'},                      // brown leather jacket, black shirt
  5101: {k: 'tee', sl: 'short', lo: 'pants', loCol: '#24272f'},      // Nishinoya: red T-shirt
  5102: {k: 'jacket', sl: 'long', lo: 'pants', slCol: '#f2f2f2'},   // Sugawara: open white shirt over a light blue T-shirt
  5103: {k: 'blazer', sl: 'long', lo: 'pants', tie: '#e07a22', strap: '#8d9198'}, // Aone: green school blazer, orange tie, bag strap
  5104: {k: 'blazer', sl: 'long', lo: 'pants', tie: '#e07a22', strap: '#8d9198'}, // Futakuchi: the same uniform
  5201: {k: 'bare', sl: 'none', lo: 'trunks', loCol: '#2f4fa8'},     // bare chest
  5202: {k: 'tee', sl: 'short', lo: 'trunks', loCol: '#e9e3d2'},     // Akaashi: teal Hawaiian shirt with white flowers
  5203: {k: 'bare', sl: 'none', lo: 'trunks', loCol: '#2c6e57'},     // Aone: bare chest
  5204: {k: 'bare', sl: 'none', lo: 'trunks', loCol: '#1d2233'},     // dark swim trunks, swim goggles
  5205: {k: 'bare', sl: 'none', lo: 'trunks', loCol: '#2a3048', towel: '#f4f1ec'}, // towel over the shoulders
  5206: {k: 'bare', sl: 'none', lo: 'trunks', loCol: '#e2559f'},     // pink swim trunks
  5301: {k: 'yukata', sl: 'wide', lo: 'robe', tx: 'L'}, 5302: {k: 'yukata', sl: 'wide', lo: 'robe', tx: 'L'}, 5303: {k: 'yukata', sl: 'wide', lo: 'robe', tx: 'T'},
  5304: {k: 'yukata', sl: 'wide', lo: 'robe'}, 5305: {k: 'yukata', sl: 'wide', lo: 'robe', tx: 'TL', hd: {fade: [0.5, 0.64], cut: [[0, 0.5, 0.45, 1]]}}, 5306: {k: 'yukata', sl: 'wide', lo: 'robe'},
  5401: {k: 'jacket', sl: 'long', lo: 'pants', loCol: '#284f63'},    // Kunimi: white track jacket with teal stripes, teal shirt
  5402: {k: 'tee', sl: 'short', lo: 'shorts', strap: '#eceff2'},     // Koganegawa: grey T-shirt with a white band across the chest
  5501: {k: 'cloak', sl: 'wide', lo: 'robe'},                        // Oikawa: black hooded reaper cloak with a skull
  5502: {k: 'tee', sl: 'short', lo: 'pants', loCol: '#3a3f4a', tx: 'R', hd: {cut: [[0, 0, 0.27, 1], [0, 0, 0.42, 0.3]]}},      // Iwaizumi: dark T-shirt, headband
  5503: {k: 'apron', sl: 'long', lo: 'pants', apron: '#8a6a4a', tx: 'L'},     // white shirt, brown apron
  5504: {k: 'jacket', sl: 'long', lo: 'pants'},                      // dark red jacket over a black shirt
  5505: {k: 'shirt', sl: 'long', lo: 'pants', cape: ['#1b1a22', '#a8202e']}, // Bokuto: vampire, frilled shirt, black and red cape
  5506: {k: 'apron', sl: 'long', lo: 'pants', apron: '#c9b08a', tie: '#2a2a2e'}, // waiter: white shirt, bow tie, beige apron
  5507: {k: 'apron', sl: 'short', lo: 'pants', apron: '#3a3d44'},    // white T-shirt, dark apron
  5601: {k: 'sweater', sl: 'long', lo: 'pants', loCol: '#4a4038', tx: 'L'},   // Tendo: cream sweater
  5602: {k: 'jacket', sl: 'long', lo: 'pants', puffy: 1.1},          // Atsumu: beige parka with a teal lining
  5603: {k: 'jacket', sl: 'long', lo: 'pants', puffy: 1.18, tx: 'R'},         // Osamu: purple puffer jacket, black turtleneck
  5701: {k: 'jacket', sl: 'long', lo: 'pants', puffy: 1.16},         // Korai: white and light blue ski suit, goggles on the head
  5702: {k: 'sweater', sl: 'long', lo: 'pants', loCol: '#5b4b3c', tx: 'R'},   // Hirugami: cream cable-knit sweater
  5801: {k: 'blazer', sl: 'long', lo: 'pants', tie: '#b3283a', tx: 'T'},      // Kenma: navy school blazer, red tie
  5802: {k: 'blazer', sl: 'long', lo: 'pants', tie: '#b3283a', tx: 'T'},      // Lev: navy school blazer
  5901: {k: 'jacket', sl: 'long', lo: 'pants', tx: 'L', hd: {fade: [0.52, 0.68]}},                      // Hinata: brown suit jacket, black shirt
  5902: {k: 'jacket', sl: 'long', lo: 'pants', tx: 'TL'},                      // Kageyama: white suit jacket, black shirt
  5903: {k: 'shirt', sl: 'long', lo: 'pants', slCol: '#f1f1f1', tie: '#7a1f2a', tx: 'T'}, // Nishinoya: blue checked vest, white shirt, tie
  6001: {k: 'jersey', sl: 'short', lo: 'shorts'},                    // Kuroo: red Nekoma jersey
  6002: {k: 'jacket', sl: 'long', lo: 'pants'},                      // dark team jacket
  6101: {k: 'cloak', sl: 'wide', lo: 'robe', tx: 'TL'},                        // Tsukishima: black witch cloak and hat
  6102: {k: 'cloak', sl: 'wide', lo: 'robe'}                         // Yamaguchi: white ghost sheet
};
const hexRgb = h => { h = String(h || '888').replace('#', ''); const n = parseInt(h.length === 3 ? h.replace(/(.)/g, '$1$1') : h, 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };
const mixc = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const shade = (c, f) => [c[0] * f, c[1] * f, c[2] * f];
// what a player wears: from his picture's colours and, for SP versions, the outfit above
function specOf(p) {
  const id = p.id, d = (HFH.M3D_DATA || {})[id] || null, pal = d ? d.p : ['3a3230', 'f0cba6', '7d8794', '4f5866', '9aa6b2', 0];
  const sp = SP[id] || {k: 'jersey', sl: 'short', lo: 'shorts'};
  const skin = hexRgb(pal[1]), main = hexRgb(pal[2]);
  const bareArms = sp.sl === 'none' || (sp.k === 'jersey' && d && d.ab);
  const sleeve = sp.slCol ? hexRgb(sp.slCol) : d ? hexRgb(d.sl) : main;
  let lo = sp.loCol ? hexRgb(sp.loCol) : d ? hexRgb(d.sh) : shade(main, 0.5);
  if (sp.lo === 'robe') lo = main;
  return {id, k: sp.k, sl: sp.sl, lo: sp.lo, skin, hair: hexRgb(pal[0]), main, sec: hexRgb(pal[3]), acc: hexRgb(pal[4]), sleeve: bareArms ? skin : sleeve,
    bareArms, loCol: lo, puffy: sp.puffy || (sp.k === 'sweater' ? 1.06 : 1), tie: sp.tie && hexRgb(sp.tie), strap: sp.strap && hexRgb(sp.strap), apron: sp.apron && hexRgb(sp.apron),
    cape: sp.cape && sp.cape.map(hexRgb), towel: sp.towel && hexRgb(sp.towel), crop: d ? d.c : null, face: d ? d.f : null, tx: sp.tx || '', hd: sp.hd || null};
}
P3D.specOf = specOf;

// ---------------------------------------------------------------- math (column-major 4x4, like WebGL)
function m4() { const m = new Float32Array(16); m[0] = m[5] = m[10] = m[15] = 1; return m; }
function mmul(a, b, o) {
  for (let c = 0; c < 4; c++) {
    const b0 = b[c * 4], b1 = b[c * 4 + 1], b2 = b[c * 4 + 2], b3 = b[c * 4 + 3];
    o[c * 4] = a[0] * b0 + a[4] * b1 + a[8] * b2 + a[12] * b3;
    o[c * 4 + 1] = a[1] * b0 + a[5] * b1 + a[9] * b2 + a[13] * b3;
    o[c * 4 + 2] = a[2] * b0 + a[6] * b1 + a[10] * b2 + a[14] * b3;
    o[c * 4 + 3] = a[3] * b0 + a[7] * b1 + a[11] * b2 + a[15] * b3;
  }
  return o;
}
// local matrix of a node: T * Rz * Rx * Ry * S
function trs(n, o) {
  const cx = Math.cos(n.r[0]), sx = Math.sin(n.r[0]), cy = Math.cos(n.r[1]), sy = Math.sin(n.r[1]), cz = Math.cos(n.r[2]), sz = Math.sin(n.r[2]), s = n.s;
  o[0] = (cz * cy - sz * sx * sy) * s[0]; o[1] = (sz * cy + cz * sx * sy) * s[0]; o[2] = -cx * sy * s[0]; o[3] = 0;
  o[4] = -sz * cx * s[1]; o[5] = cz * cx * s[1]; o[6] = sx * s[1]; o[7] = 0;
  o[8] = (cz * sy + sz * sx * cy) * s[2]; o[9] = (sz * sy - cz * sx * cy) * s[2]; o[10] = cx * cy * s[2]; o[11] = 0;
  o[12] = n.p[0]; o[13] = n.p[1]; o[14] = n.p[2]; o[15] = 1;
  return o;
}
const node = (p, r, s) => ({p: p || [0, 0, 0], r: r || [0, 0, 0], s: s || [1, 1, 1], kids: [], meshes: [], w: m4(), l: m4(), vis: true});
const add = (parent, child) => { parent.kids.push(child); return child; };

// ---------------------------------------------------------------- geometry (z up; every face counter-clockwise seen from outside)
const G = (pos, nrm, uv, idx) => ({pos: new Float32Array(pos), nrm: new Float32Array(nrm), uv: new Float32Array(uv), idx: new Uint16Array(idx)});
// tube from z = 0 down to z = -1, radius r0 at the top and r1 at the bottom, a0..a1 the part of the circle (0 = front, +y)
function tubeG(seg, r0, r1, caps, uvf, a0, a1) {
  a0 = a0 || 0; a1 = a1 == null ? Math.PI * 2 : a1;
  const P = [], N = [], U = [], I = [], nz = r1 - r0, l = Math.hypot(1, nz);
  for (let j = 0; j <= 1; j++) for (let i = 0; i <= seg; i++) {
    const a = a0 + (a1 - a0) * i / seg, x = Math.sin(a), y = Math.cos(a), r = j ? r1 : r0;
    P.push(x * r, y * r, -j); N.push(x / l, y / l, nz / l); U.push(uvf ? uvf(a) : i / seg, j);
  }
  for (let i = 0; i < seg; i++) { const a = i, b = i + 1, c = seg + 1 + i, d = seg + 2 + i; I.push(a, b, c, b, d, c); }
  if (caps) for (const [z, r, sgn] of [[0, r0, 1], [-1, r1, -1]]) {
    const c0 = P.length / 3; P.push(0, 0, z); N.push(0, 0, sgn); U.push(0.5, 0.5);
    for (let i = 0; i <= seg; i++) { const a = i / seg * Math.PI * 2; P.push(Math.sin(a) * r, Math.cos(a) * r, z); N.push(0, 0, sgn); U.push(0.5, 0.5); }
    for (let i = 0; i < seg; i++) { if (sgn > 0) I.push(c0, c0 + 2 + i, c0 + 1 + i); else I.push(c0, c0 + 1 + i, c0 + 2 + i); }
  }
  return G(P, N, U, I);
}
function sphereG(seg, rings, zcut) {
  const P = [], N = [], U = [], I = [], tmax = zcut != null ? Math.acos(-zcut) : Math.PI;
  for (let j = 0; j <= rings; j++) for (let i = 0; i <= seg; i++) {
    const t = j / rings * tmax, a = i / seg * Math.PI * 2, x = Math.sin(t) * Math.sin(a), y = Math.sin(t) * Math.cos(a), z = Math.cos(t);
    P.push(x, y, z); N.push(x, y, z); U.push(i / seg, j / rings);
  }
  for (let j = 0; j < rings; j++) for (let i = 0; i < seg; i++) { const a = j * (seg + 1) + i, b = a + 1, c = a + seg + 1, d = c + 1; I.push(a, b, c, b, d, c); }
  return G(P, N, U, I);
}
// a sphere from the six faces of a cube (n x n squares each, the angles evenly spread), every face with its own square of the
// texture (face f: tile f of a 4 x 2 picture, see ballCanvas). v runs along the axis after next, so stripes across v run
// crosswise on neighbouring faces: the 18 panels of a volleyball
function cubeSphereG(n) {
  const P = [], U = [], I = [];
  for (let f = 0; f < 6; f++) {
    const a = f % 3, s = f < 3 ? 1 : -1, b = (a + 1) % 3, c = (a + 2) % 3, b0 = P.length / 3, tu = (f % 4) / 4, tv = Math.floor(f / 4) / 2;
    for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) {
      const u = i / n, v = j / n, q = [0, 0, 0];
      q[a] = s; q[b] = Math.tan((u * 2 - 1) * Math.PI / 4); q[c] = Math.tan((v * 2 - 1) * Math.PI / 4);
      const l = Math.hypot(q[0], q[1], q[2]); P.push(q[0] / l, q[1] / l, q[2] / l);
      U.push(tu + (1 + u * 126) / 512, tv + (1 + v * 126) / 256);
    }
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const p = b0 + j * (n + 1) + i, r = p + 1, t = p + n + 1, w = t + 1;
      if (s > 0) I.push(p, r, w, p, w, t); else I.push(p, w, r, p, t, w);
    }
  }
  return G(P, P, U, I);
}
function boxG() {
  const P = [], N = [], U = [], I = [];
  for (const [n, u, v] of [[[1, 0, 0], [0, 1, 0], [0, 0, 1]], [[-1, 0, 0], [0, 0, 1], [0, 1, 0]], [[0, 1, 0], [0, 0, 1], [1, 0, 0]], [[0, -1, 0], [1, 0, 0], [0, 0, 1]], [[0, 0, 1], [1, 0, 0], [0, 1, 0]], [[0, 0, -1], [0, 1, 0], [1, 0, 0]]]) {
    const b = P.length / 3;
    for (const [su, sv, tu, tv] of [[-1, -1, 0, 1], [1, -1, 1, 1], [1, 1, 1, 0], [-1, 1, 0, 0]]) { for (let k = 0; k < 3; k++) P.push(n[k] * 0.5 + u[k] * su * 0.5 + v[k] * sv * 0.5); N.push(...n); U.push(tu, tv); }
    I.push(b, b + 1, b + 2, b, b + 2, b + 3);
  }
  return G(P, N, U, I);
}
// flat quad in the xy plane, facing up (+z), from -0.5 to 0.5
const planeG = () => G([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0], [0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1], [0, 1, 1, 1, 1, 0, 0, 0], [0, 1, 2, 0, 2, 3]);
// the shirt texture wraps the front half of the torso (the picture's left side on the player's right) and mirrors onto the back
const torsoUV = a => { a = ((a % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI); if (a > Math.PI) a -= 2 * Math.PI; const m = Math.abs(a) > Math.PI / 2 ? Math.sign(a) * (Math.PI - Math.abs(a)) : a; return 0.5 - m / Math.PI; };
// smooth normals from the faces; the two ends of every ring (seam) get the same normal
function computeNormals(P, I, seams) {
  const N = new Float32Array(P.length);
  for (let k = 0; k < I.length; k += 3) {
    const a = I[k] * 3, b = I[k + 1] * 3, c = I[k + 2] * 3;
    const ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    N[a] += nx; N[a + 1] += ny; N[a + 2] += nz; N[b] += nx; N[b + 1] += ny; N[b + 2] += nz; N[c] += nx; N[c + 1] += ny; N[c + 2] += nz;
  }
  if (seams) for (const [p, q] of seams) for (let k = 0; k < 3; k++) { const t = N[p * 3 + k] + N[q * 3 + k]; N[p * 3 + k] = N[q * 3 + k] = t; }
  for (let q = 0; q < N.length; q += 3) { const l = Math.hypot(N[q], N[q + 1], N[q + 2]) || 1; N[q] /= l; N[q + 1] /= l; N[q + 2] /= l; }
  return N;
}
// a smooth body through rings [z, width, depth, shift x, shift y] from the top down. a0: where the seam lies (u runs from it), shape
// may move single points (hair around the face)
function loftG(rings, seg, o) {
  o = o || {};
  const P = [], U = [], I = [], seams = [], n = rings.length, a0 = o.a0 || 0;
  for (let j = 0; j < n; j++) {
    const r = rings[j];
    for (let i = 0; i <= seg; i++) {
      const a = a0 + i / seg * Math.PI * 2;
      let x = (r[3] || 0) + Math.sin(a) * r[1], y = (r[4] || 0) + Math.cos(a) * (r[2] == null ? r[1] : r[2]), z = r[0];
      if (o.shape) { const q = o.shape(a, j, x, y, z); if (q) { x = q[0]; y = q[1]; } }
      P.push(x, y, z); U.push(o.uvf ? o.uvf(a, i / seg) : i / seg, j / (n - 1));
    }
    seams.push([j * (seg + 1), j * (seg + 1) + seg]);
  }
  for (let j = 0; j < n - 1; j++) for (let i = 0; i < seg; i++) { const a = j * (seg + 1) + i, b = a + 1, c = a + seg + 1, d = c + 1; I.push(a, b, c, b, d, c); }
  return G(P, computeNormals(P, I, seams), U, I);
}
// a limb along a bone of length L: profile [share of the bone (0 joint, 1 next joint), width, depth, shift forward], grown by g
const limbRings = (prof, L, g, k) => prof.map(([t, rx, ry, cy]) => [-t * L, (rx + (g || 0)) * (k || 1), ((ry == null ? rx : ry) + (g || 0)) * (k || 1), 0, cy || 0]);
const grownRings = (rings, g, k) => rings.map(([z, rx, ry, cx, cy]) => [z, (rx + g) * (k || 1), ((ry == null ? rx : ry) + g) * (k || 1), cx || 0, cy || 0]);
// several geometries with their own placement merged into one (for the crowd, the stands and the hall): x = [geo, matrix, colour, phase]
function mergeG(list) {
  const P = [], N = [], U = [], C = [], H = [], I = [];
  for (const [g, m, col, ph] of list) {
    const b = P.length / 3;
    for (let i = 0; i < g.pos.length; i += 3) {
      const x = g.pos[i], y = g.pos[i + 1], z = g.pos[i + 2], nx = g.nrm[i], ny = g.nrm[i + 1], nz = g.nrm[i + 2];
      P.push(m[0] * x + m[4] * y + m[8] * z + m[12], m[1] * x + m[5] * y + m[9] * z + m[13], m[2] * x + m[6] * y + m[10] * z + m[14]);
      const a = m[0] * nx + m[4] * ny + m[8] * nz, bb = m[1] * nx + m[5] * ny + m[9] * nz, c = m[2] * nx + m[6] * ny + m[10] * nz, l = Math.hypot(a, bb, c) || 1;
      N.push(a / l, bb / l, c / l); C.push(col[0], col[1], col[2]); H.push(ph || 0);
    }
    for (let i = 0; i < g.uv.length; i++) U.push(g.uv[i]);
    for (const k of g.idx) I.push(b + k);
  }
  const g = G(P, N, U, I); g.col = new Float32Array(C); g.ph = new Float32Array(H); return g;
}

// ---------------------------------------------------------------- shaders
// uSkin 1: a rigged model, its vertices follow up to four bones (aJ which, aW how much); uB holds 3 rows per bone (rotation |
// translation, see rigPose). aCol.a 1 marks the patches that close an opening between an arm and the body: they take aCol.rgb
const VS_TOON = `attribute vec3 aPos; attribute vec3 aNrm; attribute vec2 aUv; attribute vec4 aCol; attribute float aPh; attribute vec4 aJ; attribute vec4 aW;
uniform mat4 uVP; uniform mat4 uM; uniform float uOut; uniform float uTime; uniform float uBob; uniform float uSkin; uniform vec4 uB[66];
varying vec3 vN; varying vec2 vUv; varying vec4 vC; varying vec3 vW;
mat4 bone(float j) { int i = int(j + 0.5) * 3; vec4 a = uB[i], b = uB[i + 1], c = uB[i + 2]; return mat4(a.x, b.x, c.x, 0.0, a.y, b.y, c.y, 0.0, a.z, b.z, c.z, 0.0, a.w, b.w, c.w, 1.0); }
void main() {
  vec3 p = aPos, nm = aNrm;
  if (uSkin > 0.5) { mat4 S = bone(aJ.x) * aW.x + bone(aJ.y) * aW.y + bone(aJ.z) * aW.z + bone(aJ.w) * aW.w; p = (S * vec4(aPos, 1.0)).xyz; nm = normalize((S * vec4(aNrm, 0.0)).xyz); }
  vec4 w = uM * vec4(p + nm * uOut, 1.0);
  w.z += uBob * max(0.0, sin(uTime * 7.0 + aPh * 6.2831)) * 0.2;
  vW = w.xyz; vN = (uM * vec4(nm, 0.0)).xyz; vUv = aUv; vC = aCol;
  gl_Position = uVP * w;
}`;
const FS_TOON = `precision mediump float;
uniform vec3 uCol; uniform vec3 uCol2; uniform sampler2D uTex; uniform float uUseTex; uniform float uVCol; uniform vec3 uEmis; uniform vec3 uLight;
uniform float uIsOut; uniform vec3 uEye; uniform float uTwo; uniform float uSpec; uniform float uAlpha;
varying vec3 vN; varying vec2 vUv; varying vec4 vC; varying vec3 vW;
void main() {
  if (uIsOut > 0.5) { gl_FragColor = vec4(0.09, 0.07, 0.08, 1.0); return; }
  vec3 n = normalize(vN);
  vec3 base = uCol;
  if (uTwo > 0.5 && !gl_FrontFacing) { base = uCol2; n = -n; }
  if (uUseTex > 0.5) { vec4 t = texture2D(uTex, vUv); base = mix(base, t.rgb, t.a); }
  base = uVCol > 0.5 ? vC.rgb : mix(base, vC.rgb, vC.a);
  vec3 l = normalize(uLight), v = normalize(uEye - vW);
  float d = dot(n, l);
  float lit = 0.62 + 0.38 * smoothstep(-0.25, 0.5, d);
  float rim = pow(1.0 - abs(dot(n, v)), 3.0);
  float sp = pow(max(dot(n, normalize(l + v)), 0.0), 40.0) * uSpec;
  // uAlpha < 1: the mirror picture in the floor, fading out with the height above the floor
  float fa = uAlpha > 0.99 ? 1.0 : uAlpha * (1.0 - smoothstep(0.0, 2.4, vW.z));
  gl_FragColor = vec4(base * lit * (0.93 + 0.07 * n.z) + rim * 0.09 + sp + uEmis, fa);
}`;
const VS_SPR = `attribute vec2 aCorner; uniform mat4 uV; uniform mat4 uP; uniform vec3 uC; uniform vec2 uSz; uniform vec2 uAnc;
varying vec2 vUv;
void main() { vec4 c = uV * vec4(uC, 1.0); c.xy += (aCorner - uAnc) * uSz; vUv = vec2(0.5 - aCorner.x, 0.5 - aCorner.y); gl_Position = uP * c; }`;
const FS_SPR = `precision mediump float; uniform sampler2D uTex; uniform vec4 uTint; varying vec2 vUv;
void main() { vec4 t = texture2D(uTex, vUv) * uTint; if (t.a < 0.03) discard; gl_FragColor = t; }`;
const VS_FLAT = `attribute vec3 aPos; attribute vec2 aUv; uniform mat4 uVP; uniform mat4 uM; uniform vec2 uUvS; varying vec2 vUv;
void main() { vUv = aUv * uUvS; gl_Position = uVP * uM * vec4(aPos, 1.0); }`;
const FS_FLAT = `precision mediump float; uniform sampler2D uTex; uniform vec4 uTint; varying vec2 vUv;
void main() { vec4 t = texture2D(uTex, vUv) * uTint; if (t.a < 0.01) discard; gl_FragColor = t; }`;
// the hall from the game: points 16 bit in the box uB0 + aPos * uB1; uMode 2 with its lightmap (Unity's double-LDR: x 2), 1 with the
// page's light on its normals, 0 as it is; uAlpha < 1: its mirror picture in the floor, fading out with the height
const VS_HALL = `attribute vec3 aPos; attribute vec2 aUv; attribute vec2 aUv1; attribute vec3 aNrm;
uniform mat4 uVP; uniform vec3 uB0; uniform vec3 uB1; uniform float uMirX; uniform float uXmV;
varying vec2 vUv; varying vec2 vUv1; varying vec3 vN; varying float vZ; varying float vX;
void main() { vec3 p = uB0 + aPos * uB1; vec3 nn = aNrm; if (uMirX > 0.5) { p.x = 2.0 * uXmV - p.x; nn.x = -nn.x; }
  vUv = aUv; vUv1 = aUv1; vN = nn; vZ = p.z; vX = p.x; gl_Position = uVP * vec4(p, 1.0); }`;
const FS_HALL = `precision mediump float;
uniform sampler2D uTex; uniform sampler2D uLM; uniform vec4 uCol; uniform float uUseTex; uniform float uMode; uniform vec3 uLight; uniform float uExp; uniform float uAlpha;
uniform float uClip; uniform float uXm;
varying vec2 vUv; varying vec2 vUv1; varying vec3 vN; varying float vZ; varying float vX;
void main() {
  if (uClip > 0.5 && vX > uXm + 0.01) discard;
  if (uClip < -0.5 && vX < uXm - 0.01) discard;
  vec4 c = uCol; if (uUseTex > 0.5) c *= texture2D(uTex, vUv);
  vec3 l = vec3(1.0);
  if (uMode > 1.5) l = texture2D(uLM, vUv1).rgb * 2.0;
  else if (uMode > 0.5) l = vec3(0.74 + 0.3 * max(dot(normalize(vN), normalize(uLight)), 0.0));
  float a = c.a * (uAlpha > 0.99 ? 1.0 : uAlpha * (1.0 - smoothstep(0.0, 3.0, vZ)));
  if (a < 0.004) discard;
  gl_FragColor = vec4(c.rgb * l * uExp, a);
}`;

// ---------------------------------------------------------------- canvas textures
const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
function woodCanvas() {
  // the honey-coloured gym floor of the game (pictures from the game, 02.11.2026): light planks, fine grain and seams
  const c = cv(512, 512), x = c.getContext('2d');
  x.fillStyle = '#dca253'; x.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 16; i++) { // planks along y
    const X = i * 32, tone = 0.93 + ((i * 37) % 11) / 90;
    x.fillStyle = `rgb(${Math.round(228 * tone)},${Math.round(165 * tone)},${Math.round(84 * tone)})`; x.fillRect(X, 0, 32, 512);
    for (let k = 0; k < 7; k++) { x.fillStyle = `rgba(150,90,30,${0.05 + ((i * 7 + k * 13) % 5) / 100})`; x.fillRect(X + 3 + ((k * 11 + i * 5) % 26), 0, 1, 512); }
    x.fillStyle = 'rgba(110,62,18,.2)'; x.fillRect(X, 0, 1.2, 512);
    for (let k = 0; k < 3; k++) { const y = ((i * 131 + k * 173) % 512); x.fillRect(X, y, 32, 1); }
  }
  return c;
}
function courtCanvas() { // 11 x 20 m (court 9 x 18 with 1 m around), 40 px per m: only the white lines, the floor shows through
  const S = 40, c = cv(512, 1024), x = c.getContext('2d');
  x.clearRect(0, 0, 512, 1024);
  x.strokeStyle = '#fbf8f0'; x.lineWidth = 4;
  x.strokeRect(S, S, 9 * S, 18 * S);
  for (const y of [6, 9, 12]) { x.beginPath(); x.moveTo(S, S + y * S); x.lineTo(10 * S, S + y * S); x.stroke(); }
  return c;
}
function netCanvas() {
  const c = cv(256, 64), x = c.getContext('2d'); x.clearRect(0, 0, 256, 64);
  x.strokeStyle = 'rgba(20,20,22,.85)'; x.lineWidth = 1.4;
  for (let i = 0; i <= 256; i += 8) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, 64); x.stroke(); }
  for (let j = 0; j <= 64; j += 8) { x.beginPath(); x.moveTo(0, j); x.lineTo(256, j); x.stroke(); }
  return c;
}
// the volleyball for cubeSphereG: one 128 px square per cube face, three panels across it (yellow, blue, yellow; blue, yellow,
// blue on the faces of the second axis), a little shade towards the seams, dark seams between the panels and round each face
function ballCanvas() {
  const c = cv(512, 256), x = c.getContext('2d'), Y = '#f5c419', B = '#1f4fb0', T = 128 / 3;
  x.fillStyle = '#2b2c34'; x.fillRect(0, 0, 512, 256);
  for (let f = 0; f < 6; f++) {
    const ox = (f % 4) * 128, oy = Math.floor(f / 4) * 128, cols = f % 3 === 1 ? [B, Y, B] : [Y, B, Y];
    for (let k = 0; k < 3; k++) {
      const y0 = oy + k * T, g = x.createLinearGradient(0, y0, 0, y0 + T);
      x.fillStyle = cols[k]; x.fillRect(ox, y0, 128, T + 0.5);
      g.addColorStop(0, 'rgba(0,0,0,.13)'); g.addColorStop(0.3, 'rgba(255,255,255,0)'); g.addColorStop(0.5, 'rgba(255,255,255,.07)'); g.addColorStop(0.7, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(0,0,0,.13)');
      x.fillStyle = g; x.fillRect(ox, y0, 128, T + 0.5);
    }
    x.strokeStyle = '#2b2c34'; x.lineWidth = 2.6;
    for (const k of [1, 2]) { x.beginPath(); x.moveTo(ox, oy + k * T); x.lineTo(ox + 128, oy + k * T); x.stroke(); }
    x.lineWidth = 3; x.strokeRect(ox, oy, 128, 128);
  }
  return c;
}
function blobCanvas(inner, outer) {
  const c = cv(64, 64), x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 2, 32, 32, 31);
  g.addColorStop(0, inner); g.addColorStop(1, outer); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return c;
}
function ringCanvas() {
  const c = cv(128, 128), x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 30, 64, 64, 63);
  g.addColorStop(0, 'rgba(255,214,90,0)'); g.addColorStop(0.55, 'rgba(255,214,90,.95)'); g.addColorStop(0.75, 'rgba(255,140,40,.6)'); g.addColorStop(1, 'rgba(255,120,30,0)');
  x.fillStyle = g; x.fillRect(0, 0, 128, 128); return c;
}
// the gym's walls (pictures from the game): orange wooden panels below the gallery, 2.4 m per picture (two panels)
function panelCanvas() {
  const c = cv(256, 256), x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, '#e9aa55'); g.addColorStop(1, '#d08b38'); x.fillStyle = g; x.fillRect(0, 0, 256, 256);
  for (const X of [0, 128]) { x.fillStyle = 'rgba(255,236,200,.2)'; x.fillRect(X + 3, 0, 4, 256); x.fillStyle = 'rgba(120,64,16,.55)'; x.fillRect(X, 0, 2, 256); }
  x.fillStyle = 'rgba(120,64,16,.4)'; x.fillRect(0, 118, 256, 2); x.fillStyle = 'rgba(255,236,200,.15)'; x.fillRect(0, 121, 256, 2);
  return c;
}
// above the gallery: windows with blue curtains between concrete posts with orange strips (4.8 m per picture)
function upperCanvas() {
  const c = cv(256, 256), x = c.getContext('2d');
  x.fillStyle = '#dcd8cf'; x.fillRect(0, 0, 256, 256);
  x.fillStyle = '#f4f3ef'; x.fillRect(22, 44, 212, 152);
  const cg = x.createLinearGradient(0, 50, 0, 192); cg.addColorStop(0, '#97b3d8'); cg.addColorStop(1, '#6f8fbd');
  x.fillStyle = cg; x.fillRect(28, 50, 200, 140);
  for (let i = 0; i < 20; i++) { x.fillStyle = i % 2 ? 'rgba(255,255,255,.1)' : 'rgba(30,50,90,.12)'; x.fillRect(28 + i * 10, 50, 5, 140); }
  x.fillStyle = '#f4f3ef'; x.fillRect(126, 50, 4, 140); x.fillRect(28, 118, 200, 3);
  x.fillStyle = '#c4beb2'; x.fillRect(0, 0, 14, 256); x.fillRect(242, 0, 14, 256);
  x.fillStyle = '#d68f3a'; x.fillRect(4, 28, 7, 192); x.fillRect(245, 28, 7, 192);
  x.fillStyle = '#bdb7ab'; x.fillRect(0, 224, 256, 32); x.fillRect(0, 0, 256, 16);
  return c;
}
// the gallery's railing: white bars, see-through (2 m per picture)
function railCanvas() {
  const c = cv(256, 64), x = c.getContext('2d'); x.clearRect(0, 0, 256, 64);
  x.fillStyle = '#f2f1ec'; x.fillRect(0, 0, 256, 7); x.fillRect(0, 57, 256, 5);
  for (let X = 4; X < 256; X += 16) x.fillRect(X, 0, 3, 64);
  return c;
}
function doorCanvas() {
  const c = cv(128, 128), x = c.getContext('2d');
  x.fillStyle = '#7d5226'; x.fillRect(0, 0, 128, 128);
  x.fillStyle = '#c99050'; x.fillRect(7, 7, 56, 121); x.fillRect(65, 7, 56, 121);
  x.fillStyle = 'rgba(120,70,25,.18)'; for (let i = 0; i < 12; i++) x.fillRect(9 + i * 9.5, 7, 1, 121);
  x.fillStyle = '#4a5058'; x.fillRect(26, 20, 7, 66); x.fillRect(95, 20, 7, 66);
  x.fillStyle = 'rgba(255,255,255,.25)'; x.fillRect(27, 22, 2, 60); x.fillRect(96, 22, 2, 60);
  x.fillStyle = '#b8bcc2'; x.fillRect(55, 66, 4, 12); x.fillRect(69, 66, 4, 12);
  return c;
}
function grilleCanvas() {
  const c = cv(128, 32), x = c.getContext('2d');
  x.fillStyle = '#5c6268'; x.fillRect(0, 0, 128, 32);
  x.fillStyle = '#3b4045'; for (let y = 5; y < 30; y += 5) x.fillRect(3, y, 122, 2);
  x.fillStyle = '#7b8288'; x.fillRect(0, 0, 128, 2); x.fillRect(0, 30, 128, 2);
  return c;
}
// basketball board: glass with a white frame and the small square
function boardCanvas() {
  const c = cv(128, 64), x = c.getContext('2d'); x.clearRect(0, 0, 128, 64);
  x.fillStyle = 'rgba(214,226,236,.4)'; x.fillRect(0, 0, 128, 64);
  x.strokeStyle = '#f5f5f2'; x.lineWidth = 6; x.strokeRect(3, 3, 122, 58); x.lineWidth = 3; x.strokeRect(46, 30, 36, 26);
  return c;
}

// ---------------------------------------------------------------- pictures: the head picture and the chest of the lineup art
const imgCache = {};
function loadImg(url) {
  if (!url) return Promise.reject(new Error('no url'));
  if (!imgCache[url]) imgCache[url] = new Promise((res, rej) => { const im = new Image(); im.decoding = 'async'; im.onload = () => res(im); im.onerror = rej; im.src = url; });
  return imgCache[url];
}
// head picture: the shoulders at the bottom fade out, so the head sits on the 3D body
function headCanvas(im, hd) {
  const c = cv(128, 128), x = c.getContext('2d'), s = 128 / im.width, f = (hd && hd.fade) || [0.62, 0.86];
  x.drawImage(im, 0, 0, 128, im.height * s);
  x.globalCompositeOperation = 'destination-in';
  const g = x.createLinearGradient(0, 0, 0, 128); g.addColorStop(0, '#000'); g.addColorStop(f[0], '#000'); g.addColorStop(f[1], 'rgba(0,0,0,0)');
  x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  // held things next to the head are cut away
  x.globalCompositeOperation = 'destination-out';
  for (const r of (hd && hd.cut) || []) x.fillRect(r[0] * 128, r[1] * 128, (r[2] - r[0]) * 128, (r[3] - r[1]) * 128);
  return c;
}
// things the character holds in the picture stay out (test, 02.11.2026: the pumpkin, Kenma's desk): tx 'T' takes only the upper
// part of the chest, 'L' or 'R' only the free half, mirrored onto the other half
function chestCanvas(atlas, cell, crop, mode) {
  const c = cv(128, 128), x = c.getContext('2d');
  const ax = cell[1], ay = cell[2]; let [x0, y0, x1, y1] = crop; mode = mode || '';
  if (mode.includes('T')) y1 = y0 + (y1 - y0) * 0.52;
  const w = Math.max(1, x1 - x0), h = Math.max(1, y1 - y0);
  if (mode.includes('L') || mode.includes('R')) {
    const L = mode.includes('L'), hx = L ? x0 : x0 + w / 2;
    x.drawImage(atlas, ax + hx, ay + y0, w / 2, h, L ? 0 : 64, 0, 64, 128);
    x.save(); x.translate(L ? 128 : 64, 0); x.scale(-1, 1); x.drawImage(atlas, ax + hx, ay + y0, w / 2, h, 0, 0, 64, 128); x.restore();
  } else x.drawImage(atlas, ax + x0, ay + y0, w, h, 0, 0, 128, 128);
  return c;
}

// ---------------------------------------------------------------- poses and animations
// angles in degrees: s = shoulder [forward, sideways], e = elbow, h = hip forward, k = knee; lean forward, tw = turn, z = jump,
// go = how far the player has moved from his spot towards the ball (0..1)
const READY = {lean: 16, tw: 0, z: 0, go: 0, sL: [40, 14], sR: [40, 14], eL: 42, eR: 42, hL: 24, hR: 24, kL: 42, kR: 42};
const K = o => Object.assign({}, READY, o);
const CLIPS = {
  // c: share of the clip at which the ball is touched
  receive: {c: 0.5, k: [[0, K({})], [0.28, K({go: 0.7, lean: 32, hL: 58, hR: 58, kL: 96, kR: 96, sL: [72, -6], sR: [72, -6], eL: 4, eR: 4})], [0.5, K({go: 1, lean: 24, hL: 42, hR: 42, kL: 64, kR: 64, sL: [96, -8], sR: [96, -8], eL: 0, eR: 0})], [0.78, K({go: 1, lean: 20, hL: 32, hR: 32, kL: 50, kR: 50, sL: [62, 4], sR: [62, 4], eL: 18, eR: 18})], [1, K({go: 1})]]},
  save: {c: 0.48, k: [[0, K({})], [0.24, K({go: 0.6, lean: 48, hL: 72, hR: 20, kL: 100, kR: 40, sL: [64, 20], sR: [104, -4], eL: 8, eR: 4})], [0.48, K({go: 1, z: -0.3, lean: 74, hL: 18, hR: -18, kL: 30, kR: 8, sL: [118, 16], sR: [124, -8], eL: 0, eR: 0})], [0.74, K({go: 1, z: -0.42, lean: 84, hL: 6, hR: -12, kL: 16, kR: 6, sL: [150, 20], sR: [150, -6], eL: 10, eR: 10})], [1, K({go: 1})]]},
  set: {c: 0.5, k: [[0, K({})], [0.26, K({go: 0.8, lean: 6, hL: 30, hR: 30, kL: 56, kR: 56, sL: [150, 16], sR: [150, 16], eL: 96, eR: 96})], [0.5, K({go: 1, z: 0.1, lean: 0, hL: 8, hR: 8, kL: 14, kR: 14, sL: [172, 10], sR: [172, 10], eL: 24, eR: 24})], [0.78, K({go: 1, lean: 6, hL: 14, hR: 14, kL: 24, kR: 24, sL: [140, 16], sR: [140, 16], eL: 40, eR: 40})], [1, K({go: 1})]]},
  dump: {c: 0.55, k: [[0, K({})], [0.26, K({go: 0.8, hL: 36, hR: 36, kL: 62, kR: 62, sL: [150, 16], sR: [150, 16], eL: 92, eR: 92})], [0.55, K({go: 1, z: 0.55, tw: 26, lean: 0, hL: 10, hR: 14, kL: 20, kR: 30, sL: [176, 6], sR: [118, 22], eL: 6, eR: 64})], [0.8, K({go: 1, z: 0.12, tw: 10, sL: [120, 14], sR: [80, 16], eL: 30, eR: 40})], [1, K({go: 1})]]},
  spike: {c: 0.62, k: [[0, K({})], [0.16, K({go: 0.45, lean: 30, hL: 52, hR: -22, kL: 28, kR: 62, sL: [-48, 10], sR: [-48, 10], eL: 10, eR: 10})], [0.32, K({go: 0.85, lean: 36, hL: 62, hR: 62, kL: 98, kR: 98, sL: [-72, 12], sR: [-72, 12], eL: 4, eR: 4})],
    [0.46, K({go: 0.95, z: 0.8, lean: 4, hL: 22, hR: 36, kL: 72, kR: 84, sL: [166, 10], sR: [172, 26], eL: 18, eR: 112, tw: -12})], [0.62, K({go: 1, z: 1.0, lean: -6, hL: 26, hR: 26, kL: 62, kR: 62, sL: [60, 10], sR: [126, 10], eL: 40, eR: 4, tw: 14})],
    [0.8, K({go: 1, z: 0.3, lean: 22, hL: 30, hR: 30, kL: 44, kR: 44, sL: [40, 10], sR: [30, 10], eL: 20, eR: 20})], [1, K({go: 1})]]},
  serve: {c: 0.56, k: [[0, K({lean: 4, sL: [96, 2], eL: 8, sR: [60, 28], eR: 62, hL: 6, hR: 6, kL: 10, kR: 10})], [0.2, K({lean: 2, sL: [176, 4], eL: 0, sR: [140, 22], eR: 122, hL: 10, hR: 10, kL: 28, kR: 28})],
    [0.38, K({go: 0.35, lean: 22, hL: 52, hR: 52, kL: 90, kR: 90, sL: [-36, 10], sR: [-60, 10], eL: 10, eR: 10})], [0.56, K({go: 0.65, z: 0.62, lean: -6, sL: [72, 10], sR: [132, 10], eL: 30, eR: 4, hL: 20, hR: 20, kL: 58, kR: 58})],
    [0.78, K({go: 0.85, z: 0.18, lean: 16, sL: [40, 10], sR: [22, 10], eR: 30})], [1, K({go: 1})]]},
  block: {c: 0.55, k: [[0, K({})], [0.26, K({go: 0.6, lean: 10, hL: 46, hR: 46, kL: 88, kR: 88, sL: [100, 16], sR: [100, 16], eL: 82, eR: 82})], [0.55, K({go: 1, z: 0.86, lean: -3, hL: 8, hR: 8, kL: 14, kR: 14, sL: [178, -4], sR: [178, -4], eL: 2, eR: 2})],
    [0.8, K({go: 1, z: 0.24, sL: [150, 8], sR: [150, 8], eL: 20, eR: 20, hL: 26, hR: 26, kL: 46, kR: 46})], [1, K({go: 1})]]},
  cheer: {c: 0, k: [[0, K({})], [0.18, K({z: 0.26, lean: 0, sL: [170, 34], sR: [170, 34], eL: 10, eR: 10, hL: 8, hR: 8, kL: 18, kR: 18})], [0.38, K({z: 0, sL: [150, 30], sR: [150, 30], eL: 20, eR: 20})], [0.58, K({z: 0.26, sL: [172, 36], sR: [172, 36], eL: 8, eR: 8, hL: 8, hR: 8, kL: 18, kR: 18})], [0.8, K({z: 0, sL: [120, 24], sR: [120, 24]})], [1, K({})]]},
  sad: {c: 0, k: [[0, K({})], [0.4, K({lean: 34, sL: [10, 4], sR: [10, 4], eL: 8, eR: 8, hL: 20, hR: 20, kL: 26, kR: 26})], [0.8, K({lean: 30, sL: [8, 4], sR: [8, 4]})], [1, K({})]]}
};
const smooth = t => t * t * (3 - 2 * t);
const POSE_KEYS = ['lean', 'tw', 'z', 'go', 'eL', 'eR', 'hL', 'hR', 'kL', 'kR'];
function sample(clip, t, out) {
  const ks = clip.k; let i = 0; while (i < ks.length - 2 && t > ks[i + 1][0]) i++;
  const [ta, a] = ks[i], [tb, b] = ks[i + 1], s = smooth(Math.max(0, Math.min(1, (t - ta) / Math.max(1e-6, tb - ta))));
  for (const k of POSE_KEYS) out[k] = a[k] + (b[k] - a[k]) * s;
  out.sL = [a.sL[0] + (b.sL[0] - a.sL[0]) * s, a.sL[1] + (b.sL[1] - a.sL[1]) * s];
  out.sR = [a.sR[0] + (b.sR[0] - a.sR[0]) * s, a.sR[1] + (b.sR[1] - a.sR[1]) * s];
  return out;
}

// ---------------------------------------------------------------- rigged models: the pose turns their bones
// The TRELLIS models carry a Mixamo skeleton (Make-It-Animatable, 05.11.2026) with skin weights from tools/rig/heat_rig.py; their
// rest pose is the model's own (mostly an A-pose). A pose turns the bones the way it turns the joints of a built figure: the
// lean and the turn bend the spine over its three joints, the shoulders and elbows swing the arms (an arm first turned to hang
// straight down, so 0 means the same as for a built figure), hips and knees swing the legs from their own stance, the feet stay
// flat, and the hips go down until the lower foot stands where it stood. Figure space: x sideways, y forward, z up.
// MIR (25.12.2026): the page's picture of the court is mirrored, so that our half is on the left (see "camera" below). A model put into
// it as it is came out as its own mirror picture: jersey numbers back to front, right-handers hitting with the left. So the models
// and the game's motions are turned round once more, left to right, where they are read (animClips, attachGLB) and posed
// (rigPose): x is the figure's left here, and in the picture everything is the right way round. MIR = 1 would be a court that is not mirrored.
const MIR = -1;
const RIG_BONES = ['Hips', 'Spine', 'Spine1', 'Spine2', 'Neck', 'Head', 'LeftShoulder', 'LeftArm', 'LeftForeArm', 'LeftHand', 'RightShoulder', 'RightArm',
  'RightForeArm', 'RightHand', 'LeftUpLeg', 'LeftLeg', 'LeftFoot', 'LeftToeBase', 'RightUpLeg', 'RightLeg', 'RightFoot', 'RightToeBase'];
const RIG_PAR = [-1, 0, 1, 2, 3, 4, 3, 6, 7, 8, 3, 10, 11, 12, 0, 14, 15, 16, 0, 18, 19, 20];
const NB = RIG_BONES.length;
// 3x3 rotations, row by row
const r3 = (a, b) => [a[0] * b[0] + a[1] * b[3] + a[2] * b[6], a[0] * b[1] + a[1] * b[4] + a[2] * b[7], a[0] * b[2] + a[1] * b[5] + a[2] * b[8],
  a[3] * b[0] + a[4] * b[3] + a[5] * b[6], a[3] * b[1] + a[4] * b[4] + a[5] * b[7], a[3] * b[2] + a[4] * b[5] + a[5] * b[8],
  a[6] * b[0] + a[7] * b[3] + a[8] * b[6], a[6] * b[1] + a[7] * b[4] + a[8] * b[7], a[6] * b[2] + a[7] * b[5] + a[8] * b[8]];
const r3v = (m, v) => [m[0] * v[0] + m[1] * v[1] + m[2] * v[2], m[3] * v[0] + m[4] * v[1] + m[5] * v[2], m[6] * v[0] + m[7] * v[1] + m[8] * v[2]];
const rX = a => { const c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, c, -s, 0, s, c]; };
const rY = a => { const c = Math.cos(a), s = Math.sin(a); return [c, 0, s, 0, 1, 0, -s, 0, c]; };
const rZ = a => { const c = Math.cos(a), s = Math.sin(a); return [c, -s, 0, s, c, 0, 0, 0, 1]; };
const I3 = [1, 0, 0, 0, 1, 0, 0, 0, 1];
const vnorm = v => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
// the shortest turn of the unit vector a onto the unit vector b
function rTo(a, b) {
  const c = a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  if (c < -0.9999) { const p = vnorm(Math.abs(a[0]) < 0.9 ? [0, a[2], -a[1]] : [-a[2], 0, a[0]]); return [2 * p[0] * p[0] - 1, 2 * p[0] * p[1], 2 * p[0] * p[2], 2 * p[1] * p[0], 2 * p[1] * p[1] - 1, 2 * p[1] * p[2], 2 * p[2] * p[0], 2 * p[2] * p[1], 2 * p[2] * p[2] - 1]; }
  const v = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], k = 1 / (1 + c);
  return [c + v[0] * v[0] * k, -v[2] + v[0] * v[1] * k, v[1] + v[0] * v[2] * k, v[2] + v[1] * v[0] * k, c + v[1] * v[1] * k, -v[0] + v[1] * v[2] * k,
    -v[1] + v[2] * v[0] * k, v[0] + v[2] * v[1] * k, c + v[2] * v[2] * k];
}
// bp: the rest positions of the 22 joints (figure space, NB x 3); the arms get the turn that lets them hang straight down
function rigPrepare(bp) {
  const P = k => [bp[k * 3], bp[k * 3 + 1], bp[k * 3 + 2]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], down = [0, 0, -1];
  const A = {};
  for (const [s, f, h] of [[7, 8, 9], [11, 12, 13]]) {
    A[s] = rTo(vnorm(sub(P(f), P(s))), down);
    A[f] = r3(rTo(vnorm(r3v(A[s], sub(P(h), P(f)))), down), A[s]);
  }
  return {bp: Float32Array.from(bp), A, foot: Math.min(bp[16 * 3 + 2], bp[20 * 3 + 2])};
}
// the bone matrices of a pose (angles in degrees as in CLIPS): out gets 3 rows of 4 per bone (rotation | translation), so that
// a point x of the rest pose goes to R x + t
function rigPose(rig, pose, out) {
  const d = D2R, bp = rig.bp, A = rig.A, R = new Array(NB), tw = MIR * pose.tw * d, Q = r3(rZ(tw), rX(-pose.lean * d));
  R[0] = I3; R[1] = r3(rZ(tw / 3), rX(-pose.lean * d / 3)); R[2] = r3(rZ(tw * 2 / 3), rX(-pose.lean * d * 2 / 3));
  R[3] = R[4] = R[5] = R[6] = R[10] = Q;
  const SL = r3(Q, r3(rX(pose.sL[0] * d), rY(MIR * pose.sL[1] * d))), SR = r3(Q, r3(rX(pose.sR[0] * d), rY(-MIR * pose.sR[1] * d)));
  R[7] = r3(SL, A[7]); R[8] = R[9] = r3(SL, r3(rX(pose.eL * d), A[8]));
  R[11] = r3(SR, A[11]); R[12] = R[13] = r3(SR, r3(rX(pose.eR * d), A[12]));
  // an arm raised above the shoulder lifts its shoulder a little (the skin over the shoulder then stretches less)
  const lift = S => { const z = -S[8], up = Math.acos(Math.max(-1, Math.min(1, z))) / d; return Math.max(0, up - 70) * RIG.lift * d; };
  R[6] = r3(Q, rY(MIR * lift(SL))); R[10] = r3(Q, rY(-MIR * lift(SR)));
  R[14] = rX(pose.hL * d); R[15] = rX((pose.hL - pose.kL) * d); R[18] = rX(pose.hR * d); R[19] = rX((pose.hR - pose.kR) * d);
  R[16] = R[17] = R[20] = R[21] = I3;
  const pp = new Float64Array(NB * 3); pp[0] = bp[0]; pp[1] = bp[1]; pp[2] = bp[2];
  for (let b = 1; b < NB; b++) {
    const p = RIG_PAR[b], o = r3v(R[p], [bp[b * 3] - bp[p * 3], bp[b * 3 + 1] - bp[p * 3 + 1], bp[b * 3 + 2] - bp[p * 3 + 2]]);
    pp[b * 3] = pp[p * 3] + o[0]; pp[b * 3 + 1] = pp[p * 3 + 1] + o[1]; pp[b * 3 + 2] = pp[p * 3 + 2] + o[2];
  }
  const dz = rig.foot - Math.min(pp[16 * 3 + 2], pp[20 * 3 + 2]);
  for (let b = 0; b < NB; b++) {
    const m = R[b], t = r3v(m, [bp[b * 3], bp[b * 3 + 1], bp[b * 3 + 2]]), o = b * 12;
    out[o] = m[0]; out[o + 1] = m[1]; out[o + 2] = m[2]; out[o + 3] = pp[b * 3] - t[0];
    out[o + 4] = m[3]; out[o + 5] = m[4]; out[o + 6] = m[5]; out[o + 7] = pp[b * 3 + 1] - t[1];
    out[o + 8] = m[6]; out[o + 9] = m[7]; out[o + 10] = m[8]; out[o + 11] = pp[b * 3 + 2] - t[2] + dz;
  }
  return out;
}
// ---------------------------------------------------------------- the game's own motions (m3d_anim.js, 06.11.2026)
// The models from the game carry its skeleton, taken onto the 22 bones above, so the game's clips fit every one of them: per frame
// the turn of each bone (quaternion), the shift of the hips and the height of a jump. A clip plays at its own speed; its ball
// contact falls on the moment the page plays the ball (play). Without the file, or for a built figure, the poses above stay.
const ANIM = {};
// all the game's motions of these kinds (08.11.2026): anim/clips.json next to the page, baked from the game's animation file of
// Shirabu (230 clips, 3ds Max Biped) by the same steps as the clips above (checked: currency_ready_1 comes out the same). Loaded
// with the first match in 3D; until then, or without the file, the few clips above play.
let AX = null, axTry = false;
function loadAX() {
  if (axTry || typeof fetch !== 'function') return; axTry = true;
  try { fetch('/3d/anim/clips.json').then(r => r.ok ? r.json() : null).then(j => { if (j) { AX = j; for (const k of Object.keys(ANIM)) delete ANIM[k]; } }).catch(() => {}); } catch (e) { /* no file */ }
}
function animClips(kind) {
  const A = HFH.M3D_ANIM; loadAX();
  const src = AX && AX[kind] && AX[kind].length ? AX[kind] : A && A.clips && A.clips[kind];
  if (!src || typeof atob !== 'function') return [];
  if (!ANIM[kind]) ANIM[kind] = src.map(e => {
    const i16 = s => { const u = b64(s); return new Int16Array(u.buffer, u.byteOffset, u.length >> 1); };
    const a = {kind, name: e.name, n: e.n, c: e.c, fps: A.fps || 25, q: i16(e.q), h: i16(e.h), z: i16(e.z), b: e.b ? i16(e.b) : null};
    if (MIR < 0) { // left to right: ways and the ball change the sign of x, a turn (w, x, y, z) those of y and z
      for (let i = 0; i < a.q.length; i += 4) { a.q[i + 2] = -a.q[i + 2]; a.q[i + 3] = -a.q[i + 3]; }
      for (const v of [a.h, a.b]) if (v) for (let i = 0; i < v.length; i += 3) v[i] = -v[i];
    }
    return a;
  });
  return ANIM[kind];
}
function animClip(kind) { const L = animClips(kind); return L.length ? L[Math.floor(Math.random() * L.length)] : null; }
// only the models from the game share its rest pose (M3D_ANIM.models); a TRELLIS model would turn its arms too far
let animIds = null;
const animModel = id => { if (!animIds) { const A = HFH.M3D_ANIM; animIds = new Set(A && A.models ? A.models : []); } return animIds.has(+id); };
// the height of the jump at frame f (may lie between two frames)
function animZ(a, f) {
  const f0 = Math.max(0, Math.min(a.n - 1, Math.floor(f))), f1 = Math.min(a.n - 1, f0 + 1), s = Math.max(0, Math.min(1, f - f0));
  return (a.z[f0] * (1 - s) + a.z[f1] * s) / 1000;
}
// the bone matrices of frame f of a game clip, written like rigPose writes them: the turns of the two frames blended, then the
// joints placed from the hips outwards on this model's own rest joints (so a taller model keeps its proportions)
function animPose(rig, a, f, out) {
  const n = a.n, f0 = Math.max(0, Math.min(n - 1, Math.floor(f))), f1 = Math.min(n - 1, f0 + 1), s = Math.max(0, Math.min(1, f - f0));
  const bp = rig.bp, unit = bp[5 * 3 + 2] - Math.min(bp[17 * 3 + 2], bp[21 * 3 + 2]), R = new Array(NB), q = a.q;
  for (let b = 0; b < NB; b++) {
    const i = (f0 * NB + b) * 4, j = (f1 * NB + b) * 4;
    let w = q[i] + (q[j] - q[i]) * s, x = q[i + 1] + (q[j + 1] - q[i + 1]) * s, y = q[i + 2] + (q[j + 2] - q[i + 2]) * s, z = q[i + 3] + (q[j + 3] - q[i + 3]) * s;
    const l = Math.hypot(w, x, y, z) || 1; w /= l; x /= l; y /= l; z /= l;
    R[b] = [1 - 2 * (y * y + z * z), 2 * (x * y - w * z), 2 * (x * z + w * y), 2 * (x * y + w * z), 1 - 2 * (x * x + z * z), 2 * (y * z - w * x),
      2 * (x * z - w * y), 2 * (y * z + w * x), 1 - 2 * (x * x + y * y)];
  }
  headUp(bp, R);
  const pp = new Float64Array(NB * 3);
  for (let k = 0; k < 3; k++) pp[k] = bp[k] + (a.h[f0 * 3 + k] + (a.h[f1 * 3 + k] - a.h[f0 * 3 + k]) * s) / 10000 * unit;
  for (let b = 1; b < NB; b++) {
    const p = RIG_PAR[b], o = r3v(R[p], [bp[b * 3] - bp[p * 3], bp[b * 3 + 1] - bp[p * 3 + 1], bp[b * 3 + 2] - bp[p * 3 + 2]]);
    pp[b * 3] = pp[p * 3] + o[0]; pp[b * 3 + 1] = pp[p * 3 + 1] + o[1]; pp[b * 3 + 2] = pp[p * 3 + 2] + o[2];
  }
  for (let b = 0; b < NB; b++) {
    const m = R[b], t = r3v(m, [bp[b * 3], bp[b * 3 + 1], bp[b * 3 + 2]]), o = b * 12;
    out[o] = m[0]; out[o + 1] = m[1]; out[o + 2] = m[2]; out[o + 3] = pp[b * 3] - t[0];
    out[o + 4] = m[3]; out[o + 5] = m[4]; out[o + 6] = m[5]; out[o + 7] = pp[b * 3 + 1] - t[1];
    out[o + 8] = m[6]; out[o + 9] = m[7]; out[o + 10] = m[8]; out[o + 11] = pp[b * 3 + 2] - t[2];
  }
  return out;
}
// the head looks up (12.11.2026): in the game a look-at on the ball lifts the head that its clips bow; without it the receive ended
// with the head hanging 55 to 70 degrees forward over a chest leaning 35 (Nishinoya, the user's picture: head sunk between the
// shoulders). A head tilted further forward than HEAD_MAX is turned back by HEAD_K of the excess, two fifths of it in the neck.
const HEAD_MAX = 22, HEAD_K = 0.8;
function axisRot(ax, a) {
  const c = Math.cos(a), s = Math.sin(a), t = 1 - c, [x, y, z] = ax;
  return [t * x * x + c, t * x * y - s * z, t * x * z + s * y, t * x * y + s * z, t * y * y + c, t * y * z - s * x, t * x * z - s * y, t * y * z + s * x, t * z * z + c];
}
function headUp(bp, R) {
  const u = vnorm(r3v(R[4], [bp[15] - bp[12], bp[16] - bp[13], bp[17] - bp[14]])), tilt = Math.acos(Math.max(-1, Math.min(1, u[2]))) / D2R;
  // only a forward bow (y forward): a head thrown back in a jump stays as the clip has it
  if (tilt <= HEAD_MAX || u[1] <= 0) return;
  const ax = vnorm([u[1], -u[0], 0]), a = (tilt - HEAD_MAX) * HEAD_K * D2R;
  R[4] = r3(axisRot(ax, a * 0.4), R[4]); R[5] = r3(axisRot(ax, a), R[5]);
}
// where the ball is at frame f of a game clip (the game's Ball_Point, 08.11.2026), in the model's space: from the hips at rest, in
// head-to-toe units like the hips' shift
function animBall(rig, a, f) {
  if (!a.b) return null;
  const n = a.n, f0 = Math.max(0, Math.min(n - 1, Math.floor(f))), f1 = Math.min(n - 1, f0 + 1), s = Math.max(0, Math.min(1, f - f0));
  const bp = rig.bp, unit = bp[5 * 3 + 2] - Math.min(bp[17 * 3 + 2], bp[21 * 3 + 2]), v = k => (a.b[f0 * 3 + k] + (a.b[f1 * 3 + k] - a.b[f0 * 3 + k]) * s) / 10000 * unit;
  return [bp[0] + v(0), bp[1] + v(1), bp[2] + v(2)];
}
// ---------------------------------------------------------------- where a clip's own steps carry the body (12.11.2026)
// The user (12.11.2026): "manchmal sliden die setter einfach zum ball", "alle sliden bisschen". The game's clips run in place (the
// game moves the body itself), but the page moved a player to the ball while his clip still stood on its first frame or stepped
// on the spot, and it ran the game's run at 2.6 court units per cycle, though the figure (FIG times life size) covers about 3.8
// with it. gait(rig, a) reads from the feet on this model's skeleton how far the body goes in each frame of clip a: the foot that
// stands (the lower one, near the floor at both ends of the frame) slides back in the clip by as much as the body has to go. In
// the air the body keeps its place (the page lifts it). For a cycle (run, walk): the frames of one cycle (Run_Left ends with two
// copies of its first frame, which made the run stand still for a moment in every cycle) and the way of one cycle from the mean
// speed of the standing foot. Model units, figure space (x right, y forward).
const GAIT = new WeakMap();
function gait(rig, a) {
  let m = GAIT.get(rig); if (!m) { m = new WeakMap(); GAIT.set(rig, m); }
  let G = m.get(a); if (G) return G;
  const n = a.n, M = new Float32Array(NB * 12), bp = rig.bp, unit = bp[5 * 3 + 2] - Math.min(bp[17 * 3 + 2], bp[21 * 3 + 2]);
  const joint = b => { const o = b * 12, x = bp[b * 3], y = bp[b * 3 + 1], z = bp[b * 3 + 2]; return [M[o] * x + M[o + 1] * y + M[o + 2] * z + M[o + 3], M[o + 4] * x + M[o + 5] * y + M[o + 6] * z + M[o + 7], M[o + 8] * x + M[o + 9] * y + M[o + 10] * z + M[o + 11]]; };
  const FT = [];
  for (let f = 0; f < n; f++) { animPose(rig, a, f, M); FT.push([joint(16), joint(20)]); }
  let z0 = Infinity; for (const p of FT) z0 = Math.min(z0, p[0][2], p[1][2]);
  // the standing foot: near the floor at both ends of the frame, and of two such feet the one going back the most along the clip's
  // way (a walk keeps the swinging foot low too); the way is first taken from the lower foot
  const thr = 0.035 * unit, cum = new Float32Array(n * 2);
  let st = [], ax = null;
  for (let pass = 0; pass < 2; pass++) {
    st = [];
    for (let f = 1; f < n; f++) {
      let best = null, bk = Infinity;
      if (!(animZ(a, f - 1) > 0.01 || animZ(a, f) > 0.01)) for (const s of [0, 1]) {
        const p0 = FT[f - 1][s], p1 = FT[f][s], zz = Math.max(p0[2], p1[2]), d = [p0[0] - p1[0], p0[1] - p1[1]];
        if (zz >= z0 + thr) continue;
        const key = ax ? -(d[0] * ax[0] + d[1] * ax[1]) : zz;
        if (key < bk) { bk = key; best = d; }
      }
      cum[f * 2] = cum[f * 2 - 2] + (best ? best[0] : 0); cum[f * 2 + 1] = cum[f * 2 - 1] + (best ? best[1] : 0);
      if (best) st.push([f - 1, best]);
    }
    const ex = cum[(n - 1) * 2], ey = cum[(n - 1) * 2 + 1], el = Math.hypot(ex, ey);
    if (el < 0.05 * unit) break; // a clip on the spot: no way to follow
    ax = [ex / el, ey / el];
  }
  // one cycle: the frames before the copies of frame 0 at the end (a quaternion may come with the other sign)
  const same = (f, g) => { const q = a.q; for (let b = 0; b < NB; b++) { let d1 = 0, d2 = 0; for (let i = 0; i < 4; i++) { const u = q[(f * NB + b) * 4 + i], v = q[(g * NB + b) * 4 + i]; d1 = Math.max(d1, Math.abs(u - v)); d2 = Math.max(d2, Math.abs(u + v)); } if (Math.min(d1, d2) > 60) return false; } return true; };
  let cyc = n - 1; while (cyc > 2 && same(cyc - 1, 0)) cyc--;
  let sx = 0, sy = 0, k = 0; for (const [f, d] of st) if (f < cyc && (d[0] || d[1])) { sx += d[0]; sy += d[1]; k++; }
  const per = k ? [sx / k * cyc, sy / k * cyc] : [0, 0], len = Math.hypot(per[0], per[1]);
  // a cycle's way frame by frame: where a foot stands, as far as it goes back (so it stays where it stands); in the air (a run's
  // flight) at the mean pace. cw at frame cyc is the way of one cycle.
  const cw = new Float32Array(n * 2), d = {}; for (const [f, v] of st) d[f] = v;
  for (let f = 1; f < n; f++) { const v = d[f - 1] || [per[0] / cyc, per[1] / cyc]; cw[f * 2] = cw[f * 2 - 2] + v[0]; cw[f * 2 + 1] = cw[f * 2 - 1] + v[1]; }
  const c = Math.min(n - 1, cyc);
  G = {cum, cyc, per, len, cw, wv: [cw[c * 2], cw[c * 2 + 1]], way: Math.hypot(cw[c * 2], cw[c * 2 + 1]), ft: FT, z0, thr};
  m.set(a, G); return G;
}
// the way of a cycle from frame 0 to frame f (0 to cyc, may lie between two frames), model units
function gaitCw(G, f) {
  const n = G.cw.length / 2, f0 = Math.max(0, Math.min(n - 1, Math.floor(f))), f1 = Math.min(n - 1, f0 + 1), s = Math.max(0, Math.min(1, f - f0));
  return [G.cw[f0 * 2] + (G.cw[f1 * 2] - G.cw[f0 * 2]) * s, G.cw[f0 * 2 + 1] + (G.cw[f1 * 2 + 1] - G.cw[f0 * 2 + 1]) * s];
}
// the body's way since frame 0 at frame f (may lie between two frames), model units
function gaitAt(G, f) {
  const n = G.cum.length / 2, f0 = Math.max(0, Math.min(n - 1, Math.floor(f))), f1 = Math.min(n - 1, f0 + 1), s = Math.max(0, Math.min(1, f - f0));
  return [G.cum[f0 * 2] + (G.cum[f1 * 2] - G.cum[f0 * 2]) * s, G.cum[f0 * 2 + 1] + (G.cum[f1 * 2 + 1] - G.cum[f0 * 2 + 1]) * s];
}
const RIG = P3D.rig = {BONES: RIG_BONES, PAR: RIG_PAR, prepare: rigPrepare, pose: rigPose, CLIPS, READY, sample, lift: 0.3, mir: MIR,
  anim: {clips: animClips, clip: animClip, pose: animPose, z: animZ, gait, gaitAt, gaitCw}};

// ---------------------------------------------------------------- the renderer
// ---------------------------------------------------------------- TRELLIS models (models/mNN.json, see attachGLB)
const GLB_H = 1.85; // height in figure units, like the built figures
const glbJobs = {}, glbFiles = {};
// models/mNN.json as tools/models3d/glb_pack.py writes them (artifacts serve no .glb, and a version holds at most 511 files, so
// about seven models share one file): per model positions and UVs quantised to 16 bit, 16-bit triangles and the picture, all
// base64; b = bounding box in glTF axes. v 2 (rigged, 05.11.2026): the same plus four bones and weights per vertex, the colours
// of the patches and the bones' rest positions (k), deflated in z
function b64(s) { const t = atob(s), u = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) u[i] = t.charCodeAt(i); return u; }
const dequant = (q, b, n) => { const pos = new Float32Array(n * 3); for (let i = 0; i < n * 3; i += 3) for (let k = 0; k < 3; k++) pos[i + k] = b[k] + q[i + k] / 65535 * (b[k + 3] - b[k]); return pos; };
function parseM3D(js) {
  if (js.v === 2) return parseRig(js);
  const q = new Uint16Array(b64(js.pos).buffer), uq = new Uint16Array(b64(js.uv).buffer), n = q.length / 3, uv = new Float32Array(n * 2);
  for (let i = 0; i < n * 2; i++) uv[i] = uq[i] / 65535;
  return {pos: dequant(q, js.b, n), uv, idx: new Uint16Array(b64(js.idx).buffer), img: new Blob([b64(js.jpg)], {type: 'image/jpeg'})};
}
function parseRig(js) {
  if (typeof DecompressionStream !== 'function' || typeof Response !== 'function') return Promise.reject(new Error('no DecompressionStream'));
  const stream = new Blob([b64(js.z)]).stream().pipeThrough(new DecompressionStream('deflate'));
  return new Response(stream).arrayBuffer().then(buf => {
    const n = js.n, t = js.t, pc = js.pc; let o = 0;
    const q = new Uint16Array(buf, o, n * 3); o += n * 6;
    const uq = new Uint16Array(buf, o, n * 2); o += n * 4;
    const dq = new Uint16Array(buf, o, t * 3); o += t * 6;
    const jw = new Uint8Array(buf, o, n * 8); o += n * 8;
    const pcol = new Uint8Array(buf, o, (n - pc) * 3);
    const uv = new Float32Array(n * 2), idx = new Uint16Array(t * 3), j = new Float32Array(n * 4), w = new Float32Array(n * 4), col = new Float32Array(n * 4);
    for (let i = 0; i < n * 2; i++) uv[i] = uq[i] / 65535;
    for (let i = 0, v = 0; i < t * 3; i++) { v = (v + dq[i]) & 65535; idx[i] = v; }
    for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) { j[i * 4 + k] = jw[i * 8 + k]; w[i * 4 + k] = jw[i * 8 + 4 + k] / 255; }
    for (let i = pc; i < n; i++) { const a = (i - pc) * 3; col[i * 4] = pcol[a] / 255; col[i * 4 + 1] = pcol[a + 1] / 255; col[i * 4 + 2] = pcol[a + 2] / 255; col[i * 4 + 3] = 1; }
    return {pos: dequant(q, js.b, n), uv, idx, j, w, col, pc, pt: js.pt, k: js.k, img: new Blob([b64(js.jpg)], {type: 'image/jpeg'})};
  });
}
// loaded once per version and page, also for a second match; a file once for all its models
function loadGLB(id) {
  const G = HFH.M3D_GLB, k = G && G.ids ? G.ids.indexOf(+id) : -1;
  if (k < 0 || !G.files || typeof fetch !== 'function' || typeof atob !== 'function') return null;
  const f = G.files[G.at[k]];
  // a file changed after its first upload gets a new address (rev), else the browser keeps showing its cached copy (12.11.2026)
  if (!glbFiles[f]) glbFiles[f] = fetch(G.base + f + (G.rev && G.rev[f] ? '?r=' + G.rev[f] : '')).then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); });
  return glbJobs[id] || (glbJobs[id] = glbFiles[f].then(js => parseM3D(js.m[String(id)]))
    .then(m => (typeof createImageBitmap === 'function' ? createImageBitmap(m.img) : new Promise((ok, no) => { const im = new Image(); im.onload = () => ok(im); im.onerror = no; im.src = URL.createObjectURL(m.img); }))
      .then(bmp => Object.assign(m, {bmp}))));
}
// the hall from the game (06.11.2026: "bau auch die halle"): hall/h<id>.json as tools/models3d/game/hall_pack.py writes it, v 1:
// per group [material, lightmap 0/1, points, indices]; in z (deflated) the UVs (float), normals (8 bit), points (16 bit in the box b),
// lightmap UVs (16 bit) of all points, then the 16-bit triangles per group; the textures JPEG/PNG in tex, the lightmap one of them.
// The game's file stays out of the repo, like the models (GAME_ASSETS.md). Loaded once per page; without it the built gym stays.
const HALL = {base: '/3d/hall/', id: 1001, gallery: [-6.57, 4.0], refZ: 1.07, xm: 4.5}; // xm: the court's long middle line (the mirror for the near half) // gallery of the far side: its back x and floor height; refZ: top of the stand
let hallJob = null;
function loadHall() {
  if (hallJob) return hallJob;
  if (typeof fetch !== 'function' || typeof atob !== 'function' || typeof DecompressionStream !== 'function' || typeof Response !== 'function') return null;
  const img = t => {
    const blob = new Blob([b64(t.d)], {type: t.type === 'png' ? 'image/png' : 'image/jpeg'});
    if (typeof createImageBitmap === 'function') return createImageBitmap(blob, {premultiplyAlpha: 'none', colorSpaceConversion: 'none'});
    return new Promise((ok, no) => { const im = new Image(); im.onload = () => ok(im); im.onerror = no; im.src = URL.createObjectURL(blob); });
  };
  hallJob = fetch(HALL.base + 'h' + HALL.id + '.json').then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); }).then(js => {
    const stream = new Blob([b64(js.z)]).stream().pipeThrough(new DecompressionStream('deflate'));
    return Promise.all([new Response(stream).arrayBuffer(), Promise.all(js.tex.map(img))]).then(([buf, bmps]) => ({js, buf, bmps}));
  });
  hallJob.catch(() => { hallJob = null; });
  return hallJob;
}
// smooth normals; points at the same place (the seams of the picture's layout) share theirs, so no seams show in the light
function glbNormals(P, I) {
  const n = P.length / 3, grp = new Int32Array(n), map = new Map();
  for (let i = 0; i < n; i++) { const k = Math.round(P[i * 3] * 2000) + ',' + Math.round(P[i * 3 + 1] * 2000) + ',' + Math.round(P[i * 3 + 2] * 2000); let g = map.get(k); if (g == null) { g = map.size; map.set(k, g); } grp[i] = g; }
  const A = new Float32Array(map.size * 3);
  for (let t = 0; t < I.length; t += 3) {
    const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3;
    const ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    for (const v of [I[t], I[t + 1], I[t + 2]]) { const q = grp[v] * 3; A[q] += nx; A[q + 1] += ny; A[q + 2] += nz; }
  }
  const N = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { const q = grp[i] * 3, l = Math.hypot(A[q], A[q + 1], A[q + 2]) || 1; N[i * 3] = A[q] / l; N[i * 3 + 1] = A[q + 1] / l; N[i * 3 + 2] = A[q + 2] / l; }
  return N;
}
function rigNormals(P, I, pc, pt) {
  const N = new Float32Array(P.length);
  N.set(glbNormals(P.subarray(0, pc * 3), I.subarray(0, pt * 3)));
  for (let t = pt * 3; t < I.length; t += 3) {
    const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3;
    const ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    for (const q of [a, b, c]) { N[q] += nx; N[q + 1] += ny; N[q + 2] += nz; }
  }
  for (let q = pc * 3; q < N.length; q += 3) { const l = Math.hypot(N[q], N[q + 1], N[q + 2]) || 1; N[q] /= l; N[q + 1] /= l; N[q + 2] /= l; }
  return N;
}
P3D.hasModel = id => { const G = HFH.M3D_GLB; return !!(G && G.ids && G.ids.indexOf(+id) >= 0); };
P3D.supported = function () { try { const c = cv(2, 2); return !!(c.getContext('webgl') || c.getContext('experimental-webgl')); } catch (e) { return false; } };

P3D.create = function (host, o) {
  const canvas = document.createElement('canvas'); canvas.className = 'g-3d'; canvas.setAttribute('aria-hidden', 'true');
  let gl = null;
  try { gl = canvas.getContext('webgl', {antialias: true, alpha: false}) || canvas.getContext('experimental-webgl'); } catch (e) { gl = null; }
  if (!gl) return null;
  // the picture fills the whole screen (test, 02.11.2026: no box around the court); the camera keeps the court where the stage is
  const full = o.full || host;
  full.insertBefore(canvas, full.firstChild);
  const S = {gl, canvas, host, o, figs: {}, opp: [], ball: {p: [o.SERVE_US[0], o.SERVE_US[1], 2.4], a: null, spin: 0}, fx: [], cheer: 0, t0: performance.now(), alive: true, raf: 0, lost: false};

  // programs
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
  const prog = (vs, fs) => {
    const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const u = {}, a = {}, nu = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS), na = gl.getProgramParameter(p, gl.ACTIVE_ATTRIBUTES);
    for (let i = 0; i < nu; i++) { const n = gl.getActiveUniform(p, i).name.replace(/\[0\]$/, ''); u[n] = gl.getUniformLocation(p, n); }
    for (let i = 0; i < na; i++) { const n = gl.getActiveAttrib(p, i).name; a[n] = gl.getAttribLocation(p, n); }
    return {p, u, a};
  };
  let PT, PS, PF, PH = null;
  try { PT = prog(VS_TOON, FS_TOON); PS = prog(VS_SPR, FS_SPR); PF = prog(VS_FLAT, FS_FLAT); } catch (e) { canvas.remove(); return null; }
  try { PH = prog(VS_HALL, FS_HALL); } catch (e) { PH = null; }

  // buffers
  const upload = g => {
    const b = k => { if (!g[k]) return null; const x = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, x); gl.bufferData(gl.ARRAY_BUFFER, g[k], gl.STATIC_DRAW); return x; };
    const ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, g.idx, gl.STATIC_DRAW);
    return {pos: b('pos'), nrm: b('nrm'), uv: b('uv'), col: b('col'), colN: g.colN || 3, ph: b('ph'), j: b('j'), w: b('w'), ib, n: g.idx.length};
  };
  const tex = (src, rep) => {
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
    const pot = !(src.width & (src.width - 1)) && !(src.height & (src.height - 1));
    if (pot) { gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); }
    else gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    const w = rep && pot ? gl.REPEAT : gl.CLAMP_TO_EDGE;
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, w); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, w);
    return t;
  };
  const GEO = {
    tube: upload(tubeG(14, 1, 1, true)), cone: upload(tubeG(14, 1, 0.82, true)), torso: upload(tubeG(18, 1, 0.8, true, torsoUV)),
    sph: upload(sphereG(14, 10)), cap: upload(sphereG(14, 6, 0.08)), box: upload(boxG()), plane: upload(planeG()),
    robe: upload(tubeG(18, 1, 1.45, false)), cape: upload(tubeG(12, 1, 1.7, false, null, Math.PI * 0.55, Math.PI * 1.45)), ball: upload(cubeSphereG(12))
  };
  const sprBuf = (() => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-0.5, -0.5, 0.5, -0.5, 0.5, 0.5, -0.5, -0.5, 0.5, 0.5, -0.5, 0.5]), gl.STATIC_DRAW); return b; })();
  const T = {wood: tex(woodCanvas(), true), court: tex(courtCanvas()), net: tex(netCanvas(), true), ball: tex(ballCanvas()), blob: tex(blobCanvas('rgba(0,0,0,.55)', 'rgba(0,0,0,0)')),
    ring: tex(ringCanvas()), spark: tex(blobCanvas('rgba(255,236,170,1)', 'rgba(255,170,60,0)')),
    panel: tex(panelCanvas(), true), upper: tex(upperCanvas(), true), rail: tex(railCanvas(), true), door: tex(doorCanvas()), grille: tex(grilleCanvas()), board: tex(boardCanvas())};

  // camera: the same as the 2D view (play.js proj), mirrored so that our half is on the left
  const V = m4(), P0 = m4(), Pm = m4(), VP = m4(), VPR = m4(), MZ = m4(); MZ[10] = -1; // VPR: mirrored at the floor
  (() => {
    const E = o.CAMP.pos, R = o.CR, U = o.CU, F = o.CF, dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    V[0] = R[0]; V[1] = U[0]; V[2] = -F[0]; V[3] = 0; V[4] = R[1]; V[5] = U[1]; V[6] = -F[1]; V[7] = 0; V[8] = R[2]; V[9] = U[2]; V[10] = -F[2]; V[11] = 0;
    V[12] = -dot(R, E); V[13] = -dot(U, E); V[14] = dot(F, E); V[15] = 1;
    const f = o.CAMP.f, B = o.BOX, n = 1, fa = 160;
    P0.fill(0); P0[0] = -2 * f / B.w; P0[5] = 2 * f / B.h; P0[8] = 2 * B.x0 / B.w + 1; P0[9] = -(1 + 2 * B.y0 / B.h); P0[10] = -(fa + n) / (fa - n); P0[11] = -1; P0[14] = -2 * fa * n / (fa - n);
    Pm.set(P0); mmul(Pm, V, VP); mmul(VP, MZ, VPR);
  })();
  // P0 maps the court box (BOX) onto the stage; the canvas is larger, so the stage becomes a part of it: x' = ax x + bx w, y' = ay y + by w
  let lastLay = '', LAY = [1, 0, 1, 0], PB = P0;
  function applyP() {
    Pm.set(PB);
    // the page's own view keeps the court where the stage is; a lens of the game fills the whole picture, as in the game
    if (PB === P0) for (let c = 0; c < 4; c++) { Pm[c * 4] = LAY[0] * PB[c * 4] + LAY[1] * PB[c * 4 + 3]; Pm[c * 4 + 1] = LAY[2] * PB[c * 4 + 1] + LAY[3] * PB[c * 4 + 3]; }
    mmul(Pm, V, VP); mmul(VP, MZ, VPR);
  }
  function layout() {
    const R = full.getBoundingClientRect(), B = host.getBoundingClientRect();
    if (!R.width || !R.height || !B.width || !B.height) return;
    const key = [R.left, R.top, R.width, R.height, B.left, B.top, B.width, B.height].map(v => v.toFixed(1)).join();
    if (key === lastLay) return; lastLay = key;
    const ax = B.width / R.width, bx = (2 * (B.left - R.left) + B.width) / R.width - 1;
    const ay = B.height / R.height, by = 1 - (2 * (B.top - R.top) + B.height) / R.height;
    LAY = [ax, bx, ay, by]; S.asp = R.width / R.height;
    applyP();
  }
  let EYE = o.CAMP.pos.slice(); const LIGHT = [-0.35, 0.45, 1.0];
  // short camera moves like the game's (08.11.2026): at a serve, an Ultimate spike or block the camera flies close to the player,
  // follows him for the action and flies back; the court view stays the same otherwise
  const cN = a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  const cX = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], cD = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  function setCam(E, F) {
    const R = cN(cX(F, [0, 0, 1])), U = cX(R, F);
    V[0] = R[0]; V[1] = U[0]; V[2] = -F[0]; V[3] = 0; V[4] = R[1]; V[5] = U[1]; V[6] = -F[1]; V[7] = 0; V[8] = R[2]; V[9] = U[2]; V[10] = -F[2]; V[11] = 0;
    V[12] = -cD(R, E); V[13] = -cD(U, E); V[14] = cD(F, E); V[15] = 1;
    mmul(Pm, V, VP); mmul(VP, MZ, VPR);
    EYE = E; S.cE = E; S.cF = F; S.cR = R; S.cU = U;
  }
  function cineStep(now) {
    const C = S.cine; let k = 0;
    if (C) { const t = (now - C.t0) / C.dur; if (t >= 1 || !C.F.alive) S.cine = null; else k = smooth(Math.max(0, Math.min(1, t / 0.22, (1 - t) / 0.3))); }
    if (o.full) o.full.classList.toggle('cine3', k > 0); // the name tags follow the court view only, so they hide meanwhile
    if (k <= 0) { if (S.camK) { setCam(o.CAMP.pos, o.CF); S.camK = 0; } return; }
    const E0 = o.CAMP.pos, F0 = o.CF, P = [C.F.pos[0], C.F.pos[1], Math.max(0, (C.F.pose && C.F.pose.z) || 0) + C.h];
    const F1 = cN([P[0] - E0[0], P[1] - E0[1], P[2] - E0[2]]), E1 = [P[0] - F1[0] * C.dist, P[1] - F1[1] * C.dist, P[2] - F1[2] * C.dist];
    const E = [0, 1, 2].map(i => E0[i] + (E1[i] - E0[i]) * k), F = cN([0, 1, 2].map(i => F0[i] + (F1[i] - F0[i]) * k));
    setCam(E, F); S.camK = k;
  }
  function cine(F, ms, dist, h) { if (o.cine === false || !F || gcamOn()) return; const t = S.vnow || performance.now(); if (S.cine || (S.cineEnd && t - S.cineEnd < 6000)) return; S.cine = {F, t0: t, dur: ms, dist, h}; S.cineEnd = t + ms; }

  // ---------------------------------------------------------------- the game's camera (11.11.2026, from the game files)
  // HFH.M3D_CAM (src/m3d_cam.js): the lenses, areas and blend curves of asset/lens.ab, the switch rules of the table cameraconf and
  // slow motion and shake of cameraeffect. What the game does (HotFix_Project: CameraLens/*, MatchFeature/Lens*.cs):
  //  - every action (link: 1 serve, 2 receive, 3 set, 4 attack, 5 block, 6 rally over) looks up the rules of its group; the first
  //    rule whose conditions hold names the lenses, one is taken at random, or with the rule's chance the current lens's special
  //    lens; a rule with a key frame waits for that moment of the player's motion (start, run-up, ball contact + frames)
  //  - a lens has a follow area (where the camera stands) and a look-at area: the target (the player or the ball) is mapped from
  //    the court onto four points around a base position; damping, field of view, a stay time and the lens that comes after it
  //  - the move to a lens: its push time and path, or a time from the angle between the two views (LensUtil.CalcDynamicBlendTime)
  // The position maths itself is native code of the game and not in the files; it is rebuilt here from the data (checked on the
  // serve lenses: they stand 3 to 4 m in front of the server and look at him). Not known here and therefore drawn by lot or left
  // out: the game's result codes of a hit, skills with a cut scene of their own, the rules of single stages.
  const CAMD = HFH.M3D_CAM || null;
  const gcamOn = () => !!CAMD && o.gcam !== false && !(typeof o.gcam === 'function' && !o.gcam());
  const G = {cur: null, bl: null, q: [], acts: [], E: o.CAMP.pos.slice(), F: o.CF.slice(), fov: 30, shake: null, hand: false, on: false};
  const camSp = () => Math.max(0.25, (o.speed && +o.speed()) || 1);
  const PG = m4(), SERVE_LENS = {2: 1, 3: 1, 4: 1, 10: 1, 12: 1, 13: 1};
  function lensP(fov) {
    // a lens's field of view is the picture's height at 16:9; a narrower screen keeps the picture's width
    const asp = S.asp || 16 / 9; let fy = 1 / Math.tan(fov * Math.PI / 360), fx = fy / asp; if (asp < 16 / 9) { fx = fy * 9 / 16; fy = fx * asp; }
    const n = 0.4, fa = 170; PG.fill(0); PG[0] = -fx; PG[5] = fy; PG[10] = -(fa + n) / (fa - n); PG[11] = -1; PG[14] = -2 * fa * n / (fa - n);
    S.gf = [fx, fy]; PB = PG;
  }
  const cl01 = v => v < 0 ? 0 : v > 1 ? 1 : v;
  // a curve of the game: keys [time, value, in slope, out slope], constant outside
  function cev(K, t) {
    if (!K || !K.length) return t;
    if (t <= K[0][0]) return K[0][1];
    const n = K.length - 1; if (t >= K[n][0]) return K[n][1];
    let i = 0; while (K[i + 1][0] < t) i++;
    const a = K[i], b = K[i + 1], dt = b[0] - a[0], s = (t - a[0]) / dt, s2 = s * s, s3 = s2 * s;
    return (2 * s3 - 3 * s2 + 1) * a[1] + (s3 - 2 * s2 + s) * a[3] * dt + (-2 * s3 + 3 * s2) * b[1] + (s3 - s2) * b[2] * dt;
  }
  // the game's axes: x across the court (towards the main camera), y up, z along it (our half is z < 0); page: x + 4.5, 9 - z, y
  const figG = F => [F.pos[0] - 4.5, Math.max(0, (F.pose && F.pose.z) || 0), 9 - F.pos[1]];
  const ballG = () => [S.ball.p[0] - 4.5, S.ball.p[2], 9 - S.ball.p[1]];
  const mzOf = F => F && F.pos[1] < 9 ? -1 : 1; // a mirrored area is turned to the other half for a player there
  function areaPos(A, g, mz) {
    const mir = (A.m & 1) ? mz : 1, C = CAMD.court;
    // across the court from the near side to the far one; along it over the whole length, a mirrored area over its own half only
    // (its z offsets span half the length: checked on the look-at areas of the player lenses, which then land on the player)
    const u = cl01((C[1] / 2 - g[0]) / C[1]), v = (A.m & 1) ? cl01((g[2] * mir + C[0] / 2) / (C[0] / 2)) : cl01((g[2] + C[0] / 2) / C[0]);
    const a = cev(A.cx, u), b = cev(A.cz, v), p = A.p, r = [0, 0, 0];
    for (let i = 0; i < 3; i++) r[i] = (p[i] * (1 - b) + p[3 + i] * b) * (1 - a) + (p[6 + i] * (1 - b) + p[9 + i] * b) * a + A.d[i];
    r[2] *= mir;
    return r;
  }
  function camGoal(st) {
    const L = st.L, F = st.F && st.F.alive !== false ? st.F : null, tg = t => (t === 1 || !F) ? ballG() : figG(F);
    const gf = tg(L.f[4]), gl = tg(L.l[4]);
    const e = areaPos(CAMD.area[L.f[0]], gf, st.mz); e[1] += (gf[1] - L.f[2]) * L.f[3];
    const a = areaPos(CAMD.area[L.l[0]], gl, st.mz); a[1] += (gl[1] - L.l[2]) * L.l[3];
    const E = [e[0] + 4.5, 9 - e[2], e[1]], A = [a[0] + 4.5, 9 - a[2], a[1]];
    // the figures are FIG times larger than life: a close lens on a player keeps its picture when it stands that much further
    if (F && L.f[4] !== 1) {
      // only the close lenses (up to 8 m, fading out by 12 m): a wide lens on a player, like the one after the point, keeps its
      // place (scaled, it stood too high and showed more wall than court; the user's recording, 11.11.2026)
      const P = [F.pos[0], F.pos[1], 0], d = Math.hypot(E[0] - P[0], E[1] - P[1], E[2] - P[2]), w = cl01((12 - d) / 4);
      // the serve's close lenses stand further off than their data says here: in a recording of the game the server fills about
      // half the picture's height (Stamina.mkv), with the data alone nearly all of it
      const k = (1 + (FIG - 1) * w) * (SERVE_LENS[st.id] ? 1.6 : 1);
      for (let i = 0; i < 3; i++) { E[i] = P[i] + (E[i] - P[i]) * k; A[i] = P[i] + (A[i] - P[i]) * k; }
      A[2] += 0.3 * w; // the page's bar at the top lies over the picture: a little higher, so the head stays free
      if (SERVE_LENS[st.id]) { A[0] = P[0]; A[1] = P[1]; A[2] = 1.05 * FIG; } // the server in the middle of the picture (his chest), as in the game
    }
    // inside the hall
    // (the game's hall when it is loaded, else the page's own gym; the near wall is left out in both)
    // the game's gym: over its floor (behind our end is a stage: up there a lens looked at the wall above the stage's opening
    // from behind, the brown picture at the serve by hand in the user's recording, 11.11.2026)
    const fl = H.ready && H.info && H.info.floor, hb = fl ? [fl[0] - 0.6, fl[1] - 0.6, fl[4] + 0.6, H.b0[2] + H.b1[2]] : H.ready && H.b0 ? [H.b0[0], H.b0[1], H.b0[1] + H.b1[1], H.b0[2] + H.b1[2]] : [HW.x0, HW.y0, HW.y1, HW.top];
    // the near side: the mirror picture of the far wall closes the hall there (12.11.2026), the lens stays inside it
    // not held inside the mirrored near wall (4.63.138 did): the game's lenses on that side stand outside it with long lenses,
    // pulled in they came far too close (the user, 12.11.2026); a lens out there sees the hall as it is (drawHall)
    E[0] = Math.max(hb[0] + 1.2, Math.min(HW.x1 - 0.8, E[0])); E[1] = Math.max(hb[1] + 1.2, Math.min(hb[2] - 1.2, E[1])); E[2] = Math.max(0.35, Math.min(hb[3] - 0.8, E[2]));
    return {E, A};
  }
  function camEase(style, path, t) {
    t = cl01(t);
    switch (style) { // CinemachineBlendDefinition.Style
      case 2: return t * t; case 3: return 1 - (1 - t) * (1 - t); case 4: return t * t * t; case 5: return 1 - Math.pow(1 - t, 3); case 6: return t;
      case 7: return CAMD.blend[path] ? cev(CAMD.blend[path], t) : smooth(t);
      default: return smooth(t);
    }
  }
  // LensUtil.SwitchLens
  function camSwitch(id, F, mz) {
    const L = CAMD.lens[id]; if (!L || !CAMD.area[L.f[0]] || !CAMD.area[L.l[0]]) return false;
    const cur = G.cur;
    if (cur && cur.id === id) { if (F) { cur.F = F; cur.mz = mz; } return true; }
    const st = {id, L, F: F || null, mz: mz || 1, t0: 0, E: null, A: null}, g = camGoal(st); st.E = g.E; st.A = g.A;
    // the hall has no near wall (the page's own camera stood there): a lens that would look that way is left out
    { const dx = g.A[0] - g.E[0], dl = Math.hypot(dx, g.A[1] - g.E[1], g.A[2] - g.E[2]) || 1; if (dx / dl > 0.3) return false; }
    let time = L.push, style = L.style, path = L.path;
    const tr = cur && L.tr.find(t => t[0] === cur.id);
    if (tr) { time = tr[1]; style = tr[2]; path = tr[3]; }
    else if (cur && L.dyn) {
      const f1 = cN([g.A[0] - g.E[0], g.A[1] - g.E[1], g.A[2] - g.E[2]]), ang = Math.acos(Math.max(-1, Math.min(1, cD(G.F, f1)))) * 180 / Math.PI, K = CAMD.K;
      let t = -1;
      if (ang < CAMD.maxAngle) { const tt = (K[0] + Math.pow(ang / K[1], K[2]) * K[3]) * cur.L.out * L.in; if (ang / tt < CAMD.maxAngV) t = tt; }
      if (t < 0 && L.disc) return false;
      time = t; if (t < 0) style = 0;
    }
    const real = !!L.upd, tb = real ? S.rnow : S.vnow;
    G.bl = cur && style !== 0 && time > 0 ? {E: G.E.slice(), F: G.F.slice(), fov: G.fov, t0: tb, dur: time * 1000 / camSp(), style, path, real} : null;
    st.t0 = tb; G.cur = st;
    return true;
  }
  // SwitchConditionChecker: what the page knows of a rule's conditions
  function camCond(p, row, cur, last) {
    const v = p[1];
    switch (p[0]) {
      case 4: return true; // the result of this hit: not known when it starts
      case 5: { const g = figG(cur.F), r = row.rect; return !!r && g[0] * 100 >= r[0] && g[0] * 100 <= r[2] && g[2] * 100 >= r[1] && g[2] * 100 <= r[3]; }
      case 7: return v === (G.rallyUlt ? 1 : 0); // an Ultimate was used in this rally
      case 9: return !!last && last.link === v;
      case 11: return !!last && last.res === v;
      case 16: return (cur.opp ? 2 : 1) === v;
      case 24: return (cur.fast ? 1 : 0) === v;
      case 23: case 25: case 26: return v === 0; // a skill's own cut scene, Fate Battle: not here
      default: return false;
    }
  }
  // LinkLensSwitcher.Trigger / PrepareSwitch / SwitchLens
  function camTrig(link, seq) {
    const acts = G.acts, cur = acts[acts.length - 1], last = acts[acts.length - 2] || null; if (!cur) return;
    const row = CAMD.rules.find(r => r.g[0] === link && r.g[1] === seq && !r.off && r.c.every(p => camCond(p, r, cur, last)));
    if (!row) return;
    const fire = () => {
      G.q = G.q.filter(x => !x.rule);
      if (Math.random() * 10000 < (row.rate || 0)) { if (G.cur && G.cur.L.spec >= 0) camSwitch(G.cur.L.spec, cur.F, mzOf(cur.F)); }
      else { const ids = row.lens.slice().sort(() => Math.random() - 0.5); for (const id of ids) if (id < 0 || camSwitch(id, cur.F, mzOf(cur.F))) break; }
      camTrig(link, seq + 1);
    };
    if (row.kf) {
      const who = row.kf[0] === 12 ? last : cur; if (!who) return;
      const e = row.kf[1], t = (e === 3 ? who.tFire : e === 15 ? who.tFire - who.lead : who.t0) + (row.dev || 0) * 1000 / 30 / camSp();
      G.q.push({t, fn: fire, rule: 1});
    } else fire();
  }
  // EffectConditionChecker + LensEffectTriggerSystem: slow motion and shake at a ball contact (0) or when the ball lands (1)
  function camFx(trig, cur, last, touch) {
    if (camSp() >= 4) return false;
    const row = CAMD.fx.find(r => r.trig === trig && r.c.every(p => {
      const v = p[1];
      switch (p[0]) {
        case 1: return v === touch;
        case 2: return cur.link === v;
        case 3: return !!last && last.link === v;
        case 4: return cur.stype === r.sub;
        case 5: return !!last && last.stype === r.sub;
        case 6: return cur.type === v;
        case 7: return !!last && last.type === v;
        case 8: return !!last && !!last.crit; // the hit's result: a critical one stands for the game's strong results
        case 9: return v === ((cur.ult || (last && last.ult)) ? 1 : 0);
        case 11: return v === 3;
        case 13: return v === (cur.opp ? 1 : 0);
        default: return false;
      }
    }));
    if (!row) return false;
    const d = row.dur * 1000 / camSp();
    S.slow = {ts: row.ts, end: S.rnow + d};
    if (row.amp) G.shake = {t0: S.rnow, dur: d, amp: row.amp, freq: row.freq};
    return true;
  }
  // The start of a match (11.11.2026): StageStartLens1 of asset/lens/stagelens.ab, a Cinemachine blend list. vcam2 (fov 45) holds
  // 0.1 s, a custom blend of 3.4 s to vcam3 (fov 45), a cut to vcam7 (fov 20, from the side), which stays until the first serve's
  // lens. Positions and rotations as in the file (game axes, Unity); the game's arenas are larger than this gym, so a camera that
  // stands outside it is moved forward along its view until it is inside.
  const START = {
    cams: [{p: [6.08, 9.76, 25.16], q: [0.018, -0.982, 0.124, 0.142], fov: 45}, {p: [0, 7.61, 21.19], q: [0, -0.995, 0.096, 0], fov: 45}, {p: [36.7, 14.4, 0], q: [0.101, -0.7, 0.101, 0.7], fov: 20}],
    hold: 0.1, blend: 3.4, curve: [[0, 0, 1.428, 1.428], [0.4574, 0.6533, 1.1548, 1.1548], [0.7329, 0.8961, 0.6696, 0.6696], [0.8895, 0.9678, 0.3748, 0.3748], [1, 1, 0.2918, 0.2918]]
  };
  function startCam(c) {
    const [x, y, z, w] = c.q, f = [2 * (x * z + w * y), 2 * (y * z - w * x), 1 - 2 * (x * x + y * y)]; // Unity: rotation * forward
    let E = [c.p[0] + 4.5, 9 - c.p[2], c.p[1]]; const F = cN([f[0], -f[2], f[1]]);
    const fl = H.ready && H.info && H.info.floor, b = fl ? [fl[0] + 1.2, fl[1] + 1.2, fl[3] - 1.2, fl[4] - 1.2, H.b0[2] + H.b1[2] - 1] : [HW.x0 + 0.8, HW.y0 + 0.8, HW.x1 - 0.8, HW.y1 - 0.8, HW.top - 0.6];
    let t = 0; for (let i = 0; i < 3; i++) { const lo = [b[0], b[1], 0.5][i], hi = [b[2], b[3], b[4]][i]; if (E[i] < lo && F[i] > 0.05) t = Math.max(t, (lo - E[i]) / F[i]); if (E[i] > hi && F[i] < -0.05) t = Math.max(t, (hi - E[i]) / F[i]); }
    E = E.map((v, i) => v + F[i] * t);
    return {E, F, fov: c.fov};
  }
  function introStep(now) {
    const I = G.intro, t = (now - I.t0) / 1000, sp = camSp(), a = I.cams[0], b = I.cams[1];
    if (t * sp < START.hold) return a;
    const u = (t * sp - START.hold) / START.blend;
    if (u < 1) { const k = cev(START.curve, u); return {E: a.E.map((v, i) => v + (b.E[i] - v) * k), F: cN(a.F.map((v, i) => v + (b.F[i] - v) * k)), fov: a.fov + (b.fov - a.fov) * k}; }
    return I.cams[2];
  }
  // an action of ours or of the other side starts (after play() has set its clip)
  function camAct(F, kind, a) {
    if (!gcamOn() || !F || !F.clip) return;
    G.intro = null;
    const link = {serve: 1, receive: 2, save: 2, free: 2, set: 3, spike: 4, dump: 4, block: 5}[kind]; if (!link) return;
    a = a || {};
    const c = F.clip, ak = animKind(kind, a), rate = c.g ? c.g.rate : 1, hard = !!(a.ult || a.sk || (F.opp && a.crit));
    const act = {link, F, opp: !!F.opp, ult: !!a.ult, fast: a.sub === 'quick', crit: !!a.crit, t0: c.t0, tFire: c.t0 + (c.clip.c || 0.5) * c.dur,
      lead: link === 1 ? (CAMD.runup[ak] != null ? CAMD.runup[ak] : 14) / 30 / rate * 1000 : 0,
      type: hard ? (link === 1 || link === 3 ? 10 : 6) : 1,
      stype: link === 4 ? (a.sub === 'quick' ? 'FastSpike' : kind === 'dump' ? 'TipSpike' : 'NormalSpike') : link === 1 ? ({jfloat: 'JumpFloatServe', over: 'OverhandServe', under: 'UnderhandServe'}[a.svk] || 'JumpServe') : '',
      res: link === 4 ? (Math.random() < 0.5 ? 2 : 0) : link === 5 ? 1 + Math.floor(Math.random() * 3) : 2};
    const last = G.acts[G.acts.length - 1] || null;
    G.acts.push(act); if (G.acts.length > 8) G.acts.shift();
    G.q.push({t: act.tFire, fn: () => camFx(0, act, last, 1)});
    const hand = G.hand; G.hand = false;
    if (link === 1 && hand) { G.q = G.q.filter(x => !x.rule); camSwitch(1, null, 1); return; } // HandServeControlViewUtils.BackToBattle: lens 1
    // An Ultimate changes no lens (11.11.2026, compared with a recording of a CC match in the game, Stamina.mkv: through whole
    // rallies full of Ultimates the camera stays on the wide main lens). The rules say the same: the attack's close lenses need
    // "no Ultimate active" (condition 7), and the lenses 42 to 44 and 17 belong to the Ultimates' own scenes, which are not here.
    if (act.ult) G.rallyUlt = true;
    camTrig(link, 0);
  }
  function camPoint() {
    if (!gcamOn()) return;
    const acts = G.acts, la = acts[acts.length - 1], pv = acts[acts.length - 2] || null;
    if (la && (la.link === 4 || la.link === 1)) { if (!camFx(1, {link: 2, opp: !la.opp, type: 1, stype: '', ult: false}, la, 0)) camFx(1, la, pv, 0); }
    G.q.push({t: (S.vnow || 0) + CAMD.endDelay / camSp(), fn: () => { if (G.acts.length) camTrig(6, 0); G.acts = []; G.rallyUlt = false; }});
  }
  function camStep(now, rnow, dtv, dtr) {
    const on = gcamOn();
    if (!on) {
      if (G.on) { G.on = false; G.cur = null; G.bl = null; G.q = []; G.acts = []; S.slow = null; PB = P0; applyP(); setCam(o.CAMP.pos, o.CF); S.camK = 0; S.cE = null; }
      cineStep(now); return;
    }
    if (!G.on) { G.on = true; S.cine = null; }
    if (G.intro) { // the flight at the start, then its last camera until the first serve
      const c = introStep(now); G.E = c.E; G.F = c.F; G.fov = c.fov;
      lensP(c.fov); applyP(); setCam(c.E, c.F); if (o.full) o.full.classList.add('cine3'); if (o.onCam) o.onCam();
      return;
    }
    if (!G.cur) camSwitch(1, null, 1);
    // our serve by hand: ServeControlSystem.EnterHandServe -> lens 19, then 20
    const su = !!(o.serveUI && o.serveUI());
    if (su && !G.hand) { G.hand = true; G.q = G.q.filter(x => !x.rule); camSwitch(19, Object.values(S.figs).find(f => f.server) || null, 1); }
    if (G.q.length) { const due = G.q.filter(x => now >= x.t); if (due.length) { G.q = G.q.filter(x => now < x.t); for (const x of due) x.fn(); } }
    let c = G.cur;
    if (c.L.next >= 0 && ((c.L.upd ? rnow : now) - c.t0) >= c.L.stay * 1000 / camSp()) { camSwitch(c.L.next, c.F, c.mz); c = G.cur; }
    const L = c.L;
    if (L.act !== 0) {
      const g = camGoal(c), dt = L.upd ? dtr : dtv, kf = L.f[1] > 0 ? 1 - Math.exp(-L.f[1] * dt) : 1, kl = L.l[1] > 0 ? 1 - Math.exp(-L.l[1] * dt) : 1;
      for (let i = 0; i < 3; i++) { c.E[i] += (g.E[i] - c.E[i]) * kf; c.A[i] += (g.A[i] - c.A[i]) * kl; }
    }
    let E = c.E.slice(), Fw = cN([c.A[0] - c.E[0], c.A[1] - c.E[1], c.A[2] - c.E[2]]), fov = L.fov;
    const b = G.bl;
    if (b) {
      const t = ((b.real ? rnow : now) - b.t0) / b.dur;
      if (t >= 1) G.bl = null;
      else { const k = camEase(b.style, b.path, t); E = [0, 1, 2].map(i => b.E[i] + (E[i] - b.E[i]) * k); Fw = cN([0, 1, 2].map(i => b.F[i] + (Fw[i] - b.F[i]) * k)); fov = b.fov + (fov - b.fov) * k; }
    }
    G.E = E; G.F = Fw; G.fov = fov;
    const sh = G.shake;
    if (sh) {
      const t = (rnow - sh.t0) / sh.dur;
      if (t >= 1) G.shake = null;
      else {
        const w = rnow / 1000 * sh.freq * 2 * Math.PI * 4, am = sh.amp * 0.004 * (1 - t), R = cN(cX(Fw, [0, 0, 1])), U = cX(R, Fw);
        const dx = Math.sin(w) * 0.6 + Math.sin(w * 2.3 + 1.7) * 0.4, dy = Math.sin(w * 1.3 + 0.6) * 0.6 + Math.sin(w * 2.9 + 4.1) * 0.4;
        Fw = cN([0, 1, 2].map(i => Fw[i] + (R[i] * dx + U[i] * dy) * am));
      }
    }
    if (Math.abs(Fw[2]) > 0.995) Fw = cN([Fw[0] + 0.05, Fw[1], Fw[2]]);
    if (S.look) { const F = S.look.id < 0 ? S.opp[-1 - S.look.id] : S.figs[S.look.id], q = F ? F.pos : [4.5, 13], [dx, dy, dz, h, fv] = S.look.v; E = [q[0] + dx, q[1] + dy, dz]; Fw = cN([-dx, -dy, h - dz]); fov = fv; } // tests: a camera on one figure
    lensP(fov); applyP(); setCam(E, Fw);
    if (o.full) o.full.classList.toggle('cine3', L.f[4] !== 1); // the name tags only with the wide lenses that follow the ball
    if (o.onCam) o.onCam();
  }
  // a point of the court in the page's picture units (play.js proj) as this camera sees it; null with the page's own view
  function camProj(x, y, z) {
    if (!G.on || !S.cE || !S.gf) return null;
    const E = S.cE, d = [x - E[0], y - E[1], (z || 0) - E[2]], Z = cD(d, S.cF), B = o.BOX;
    if (Z < 0.3) return {x: B.x0 - 9 * B.w, y: B.y0 - 9 * B.h, s: 0.001};
    // from the whole picture to the stage, which the page's layers are laid over
    const nx = (-S.gf[0] * cD(d, S.cR) / Z - LAY[1]) / LAY[0], ny = (S.gf[1] * cD(d, S.cU) / Z - LAY[3]) / LAY[2];
    return {x: B.x0 + (nx + 1) / 2 * B.w, y: B.y0 + (1 - ny) / 2 * B.h, s: (B.h / 2 * S.gf[1] / LAY[2] / Z) / (o.CAMP.f / (o.Z0 || 16))};
  }

  // ---------------------------------------------------------------- the hall: a school gym like in the game (pictures from the game, 02.11.2026)
  // honey wood floor, orange wooden walls with concrete pillars, doors and air grilles, a gallery all round with a white railing and
  // the spectators on it, basketball boards on the gallery, windows with blue curtains above it, a steel roof. x0: far wall behind
  // the far side line, y0 / y1: end walls behind the end lines, g: height of the gallery, gd: its depth
  const scene = node();
  const meshes = []; // every drawn mesh: {g, n (node), col, col2, tex, out, emis, two, vcol, bob}
  const mesh = (nd, g, col, x) => { const m = Object.assign({g, n: nd, col: col || [1, 1, 1], col2: null, tex: null, out: false, emis: [0, 0, 0], two: false, vcol: false, bob: 0}, x || {}); nd.meshes.push(m); return m; };
  const HW = {x0: -5.2, x1: 26, y0: -7.6, y1: 25.6, g: 4.6, gd: 1.4, rail: 1.05, top: 11.5};
  const RXW = [Math.PI / 2, 0, -Math.PI / 2], RYW = [Math.PI / 2, 0, 0]; // turns a flat picture onto the far wall / an end wall
  const MB = (p, s, r) => { const nd = node(p, r || [0, 0, 0], s); trs(nd, nd.l); return nd.l; };
  const boxg = boxG(), sph = sphereG(8, 6), cap = sphereG(8, 4, 0.1), cylg = tubeG(10, 1, 1, true), ringg = tubeG(14, 1, 1, false), coneg = tubeG(14, 1, 0.62, false);
  const hallL = [], crowdL = [], WALLQ = [], SEEQ = []; // WALLQ / SEEQ: pictures on the walls, solid / see-through: [texture, p, r, s, uv repeat, tint]
  const BX = (p, sz, col, r) => hallL.push([boxg, MB(p, sz, r), hexRgb(col), 0]);
  const CY = (p, r, h, col) => hallL.push([cylg, MB(p, [r, r, h]), hexRgb(col), 0]); // upright, from p down by h
  {
    const {x0, x1, y0, y1, g, gd, rail, top} = HW, ym = (y0 + y1) / 2, ly = y1 - y0, xm = (x0 + x1) / 2, lx = x1 - x0, gy = ly - 2 * gd;
    const conc = '#bdb7ab', concD = '#a49e92', front = '#cfc9bd', white = '#f2f1ec', skirt = '#7b5427', uz = g + 0.32, uh = top - uz;
    // far wall: skirting, concrete pillars, the gallery with its front, the railing's posts and top rail
    BX([x0 + 0.05, ym, 0.08], [0.1, ly, 0.16], skirt);
    for (let y = y0 + 3.2; y < y1 - 1; y += 6) BX([x0 + 0.14, y, g / 2], [0.28, 0.55, g], conc);
    BX([x0 + gd / 2, ym, g + 0.16], [gd, ly, 0.32], concD);
    BX([x0 + gd - 0.07, ym, g + 0.1], [0.14, gy, 0.7], front);
    BX([x0 + gd - 0.07, ym, g + 0.45 + rail], [0.08, gy, 0.06], white);
    for (let y = y0 + gd + 1; y < y1 - gd; y += 2) BX([x0 + gd - 0.07, y, g + 0.45 + rail / 2], [0.05, 0.05, rail], white);
    WALLQ.push([T.panel, [x0 + 0.004, ym, g / 2], RXW, [ly, g, 1], [ly / 2.4, 1], [1, 1, 1, 1]]);
    WALLQ.push([T.upper, [x0 + 0.004, ym, uz + uh / 2], RXW, [ly, uh, 1], [ly / 4.8, 1], [1, 1, 1, 1]]);
    for (const y of [-4.4, 22.6]) WALLQ.push([T.door, [x0 + 0.03, y, 1.25], RXW, [2.2, 2.5, 1], [1, 1], [1, 1, 1, 1]]);
    for (const y of [3.2, 15.2]) WALLQ.push([T.grille, [x0 + 0.03, y, 0.52], RXW, [3.0, 0.46, 1], [1, 1], [1, 1, 1, 1]]);
    SEEQ.push([T.rail, [x0 + gd - 0.07, ym, g + 0.45 + rail / 2], RXW, [gy, rail, 1], [gy / 2, 1], [1, 1, 1, 1]]);
    // end walls, the same; a little darker
    for (const [y, sg] of [[y0, 1], [y1, -1]]) {
      const lg = lx - gd, xg = (x0 + gd + x1) / 2, yf = y + sg * (gd - 0.07);
      BX([xm, y + sg * 0.05, 0.08], [lx, 0.1, 0.16], skirt);
      for (let x = x0 + 3.5; x < x1 - 1; x += 6) BX([x, y + sg * 0.14, g / 2], [0.55, 0.28, g], conc);
      BX([xm, y + sg * gd / 2, g + 0.16], [lx, gd, 0.32], concD);
      BX([xg, yf, g + 0.1], [lg, 0.14, 0.7], front);
      BX([xg, yf, g + 0.45 + rail], [lg, 0.08, 0.06], white);
      for (let x = x0 + gd + 1; x < x1; x += 2) BX([x, yf, g + 0.45 + rail / 2], [0.05, 0.05, rail], white);
      WALLQ.push([T.panel, [xm, y + sg * 0.004, g / 2], RYW, [lx, g, 1], [lx / 2.4, 1], [0.9, 0.9, 0.9, 1]]);
      WALLQ.push([T.upper, [xm, y + sg * 0.004, uz + uh / 2], RYW, [lx, uh, 1], [lx / 4.8, 1], [0.9, 0.9, 0.9, 1]]);
      WALLQ.push([T.door, [1.6, y + sg * 0.03, 1.25], RYW, [2.2, 2.5, 1], [1, 1], [0.92, 0.92, 0.92, 1]]);
      SEEQ.push([T.rail, [xg, yf, g + 0.45 + rail / 2], RYW, [lg, rail, 1], [lg / 2, 1], [1, 1, 1, 1]]);
    }
    // steel roof with lamps
    BX([xm, ym, top + 0.15], [lx, ly, 0.3], '#8e9095');
    for (let y = y0 + 2; y < y1; y += 4.2) { BX([xm, y, top - 0.35], [lx, 0.22, 0.7], '#7d8085'); for (let x = x0 + 4; x < x1; x += 7) BX([x, y + 2.1, top - 0.1], [1.2, 0.3, 0.1], '#fbf8ee'); }
    // basketball boards on the gallery front: arm, see-through board, orange hoop with a white net
    for (const y of [-3, 21]) {
      BX([x0 + gd + 0.12, y, g + 0.05], [0.24, 0.12, 0.5], '#e4e4e0');
      hallL.push([ringg, MB([x0 + gd + 0.64, y, 3.66], [0.23, 0.23, 0.025]), hexRgb('#e2632a'), 0]);
      hallL.push([coneg, MB([x0 + gd + 0.64, y, 3.64], [0.23, 0.23, 0.42]), hexRgb('#f1f1ee'), 0]);
      BX([x0 + gd + 0.38, y, 3.65], [0.3, 0.05, 0.04], '#e2632a');
      SEEQ.push([T.board, [x0 + gd + 0.28, y, 4.1], RXW, [1.8, 1.05, 1], [1, 1], [1, 1, 1, 1]]);
    }
    // along the far wall on the floor: two blue benches, the score stand, a hydrant box, the ball cart
    for (const y of [3.6, 14.4]) { BX([x0 + 0.62, y, 0.44], [0.3, 2.6, 0.06], '#3f63a6'); for (const d of [-1.1, 1.1]) BX([x0 + 0.62, y + d, 0.21], [0.24, 0.06, 0.42], '#2c3f63'); }
    BX([x0 + 1.5, 22.4, 1.25], [0.06, 1.3, 0.7], '#2e6b4f'); BX([x0 + 1.54, 22.1, 1.25], [0.03, 0.5, 0.55], '#f5f2ea'); BX([x0 + 1.54, 22.7, 1.25], [0.03, 0.5, 0.55], '#f39a3c');
    for (const d of [-0.6, 0.6]) BX([x0 + 1.5, 22.4 + d, 0.6], [0.05, 0.05, 1.2], '#e8e8e4');
    BX([x0 + 0.08, 11.6, 1.25], [0.14, 0.62, 0.85], '#c9cbc6'); BX([x0 + 0.16, 11.6, 1.55], [0.02, 0.5, 0.12], '#c9302c');
    const cx = x0 + 0.95, cy = -2.2;
    for (const [dx, dy] of [[-0.35, -0.5], [0.35, -0.5], [-0.35, 0.5], [0.35, 0.5]]) { BX([cx + dx, cy + dy, 0.5], [0.04, 0.04, 0.9], '#3a5d9c'); BX([cx + dx, cy + dy, 0.05], [0.09, 0.09, 0.09], '#25262a'); }
    for (const z of [0.2, 0.95]) { BX([cx, cy - 0.5, z], [0.74, 0.03, 0.03], '#3a5d9c'); BX([cx, cy + 0.5, z], [0.74, 0.03, 0.03], '#3a5d9c'); BX([cx - 0.35, cy, z], [0.03, 1.0, 0.03], '#3a5d9c'); BX([cx + 0.35, cy, z], [0.03, 1.0, 0.03], '#3a5d9c'); }
    // the referee's stand at the far post: blue steel, a wooden step, a guard rail at the front, a ladder at the back
    const rx = -1.85, ry = 9, pz = 1.1, rc = '#2f5fb5';
    for (const [dx, dy] of [[-0.3, -0.32], [0.3, -0.32], [-0.3, 0.32], [0.3, 0.32]]) CY([rx + dx, ry + dy, pz], 0.035, pz, rc);
    BX([rx, ry, pz - 0.03], [0.74, 0.78, 0.06], rc); BX([rx, ry, pz + 0.01], [0.66, 0.7, 0.03], '#c9955a');
    for (const z of [0.35, 0.7]) { BX([rx - 0.3, ry, z], [0.03, 0.64, 0.03], rc); BX([rx + 0.3, ry, z], [0.03, 0.64, 0.03], rc); }
    for (const dy of [-0.32, 0.32]) { CY([rx + 0.3, ry + dy, pz + 0.75], 0.03, 0.75, rc); BX([rx, ry + dy, pz + 0.55], [0.6, 0.03, 0.03], rc); }
    BX([rx + 0.3, ry, pz + 0.74], [0.04, 0.68, 0.04], rc);
    for (const z of [0.3, 0.6, 0.9]) BX([rx - 0.42, ry, z], [0.03, 0.5, 0.03], rc);
    for (const dy of [-0.25, 0.25]) BX([rx - 0.42, ry + dy, 0.55], [0.03, 0.03, 1.1], rc);
  }
  // spectators on the gallery behind the railing (the player wanted spectators in the background; in the game's gym they stand up there)
  {
    const {x0, y0, y1, g, gd} = HW, gz = g + 0.32;
    const shirt = ['#d8443c', '#f2c230', '#2f62c9', '#f4f4f4', '#2e9a6a', '#f07f22', '#3b3f4a', '#c94f8a', '#7a4fc0', '#e8e1d0', '#1f2a44', '#26282d'];
    const pants = ['#2b2c31', '#3a3f55', '#1f2a44', '#4b4f58'], hair = ['#2b2420', '#1c1a1a', '#5a3e2b', '#c99b5a', '#3a2d24'], skin = ['#f2cfae', '#e8bd98', '#d8a882', '#f6d9bf'];
    let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const pick = a => hexRgb(a[Math.floor(rnd() * a.length)]);
    const person = (X, Y, side) => {
      const ph = rnd(), sc = 1.22 + rnd() * 0.16, sh = pick(shirt), up = rnd() < 0.3, sk = pick(skin);
      const P = (q, sz, col) => crowdL.push([boxg, MB([X + q[0] * sc, Y + q[1] * sc, gz + q[2] * sc], [sz[0] * sc, sz[1] * sc, sz[2] * sc]), col, ph]);
      P([0, 0, 0.45], side ? [0.34, 0.26, 0.9] : [0.26, 0.34, 0.9], pick(pants));
      P([0, 0, 1.2], side ? [0.4, 0.27, 0.62] : [0.27, 0.4, 0.62], sh);
      for (const k of [-1, 1]) P(side ? [k * 0.24, 0, up ? 1.72 : 1.18] : [0, k * 0.24, up ? 1.72 : 1.18], [0.1, 0.1, up ? 0.62 : 0.58], up ? sk : sh);
      crowdL.push([sph, MB([X, Y, gz + 1.68 * sc], [0.12 * sc, 0.12 * sc, 0.135 * sc]), sk, ph]);
      crowdL.push([cap, MB([X - (side ? 0 : 0.012), Y - (side || 0) * 0.012, gz + 1.7 * sc], [0.13 * sc, 0.13 * sc, 0.13 * sc]), pick(hair), ph]);
    };
    for (const [dx, off] of [[0.45, 0], [0.98, 0.3]]) for (let y = y0 + gd + 0.4 + off; y < y1 - gd - 0.3; y += 0.62) if (rnd() > 0.16) person(x0 + dx + (rnd() - 0.5) * 0.08, y + (rnd() - 0.5) * 0.14, 0);
    S.crowdSide = crowdL.length;
    for (const [Y, sg] of [[y0, 1], [y1, -1]]) for (const dd of [0.45, 0.98]) for (let x = x0 + 0.5; x < x0 + 9.5; x += 0.62) if (rnd() > 0.25) person(x + (rnd() - 0.5) * 0.1, Y + sg * dd, sg);
  }
  // the built gym; the hall from the game takes its place once loaded (then the spectators of the far side move onto its gallery and
  // those at the ends go: it has no gallery there)
  const gymN = add(scene, node()), crowdN = add(scene, node()), crowdE = add(scene, node());
  mesh(gymN, upload(mergeG(hallL)), [1, 1, 1], {vcol: true});
  mesh(crowdN, upload(mergeG(crowdL.slice(0, S.crowdSide))), [1, 1, 1], {vcol: true, bob: 1});
  mesh(crowdE, upload(mergeG(crowdL.slice(S.crowdSide))), [1, 1, 1], {vcol: true, bob: 1});
  // no spectators on the galleries (12.11.2026, the user: "Kannst du die Zuschauer entfernen oben auf der Plattform?"); o.crowd brings them back
  if (!o.crowd) { crowdN.vis = false; crowdE.vis = false; }
  // balls in the cart
  for (const [dx, dy, dz] of [[-0.17, -0.25, 0.42], [0.17, -0.25, 0.42], [-0.17, 0.25, 0.42], [0.17, 0.25, 0.42], [0, 0, 0.78], [0.14, -0.32, 0.78], [-0.12, 0.32, 0.78]]) {
    const b = add(gymN, node([HW.x0 + 0.95 + dx, -2.2 + dy, dz], [dx * 3, dy * 2, 0], [0.19, 0.19, 0.19])); mesh(b, GEO.ball, [1, 1, 1], {out: true}).tex = T.ball;
  }
  // net: steel posts with the blue padding round their lower part (like in the game), red and white antennas
  // (the hall from the game brings its own posts: netPosts goes then; the net itself, the band and the antennas stay, the game's
  // net is too fine to read from this far camera)
  const netN = add(scene, node()), netPosts = add(netN, node());
  for (const x of [-0.85, 9.85]) {
    mesh(add(netPosts, node([x, 9, 2.62], [0, 0, 0], [0.05, 0.05, 2.62])), GEO.tube, hexRgb('#b9bcc2'), {out: true, spec: 0.4});
    mesh(add(netPosts, node([x, 9, 1.95], [0, 0, 0], [0.17, 0.17, 1.95])), GEO.tube, hexRgb('#2b56b8'), {out: true, spec: 0.12});
    for (const z of [0.6, 1.25, 1.9]) mesh(add(netPosts, node([x, 9, z], [0, 0, 0], [0.176, 0.176, 0.05])), GEO.tube, hexRgb('#1f3f8c'));
    mesh(add(netPosts, node([x, 9, 0.05], [0, 0, 0], [0.32, 0.32, 0.05])), GEO.tube, hexRgb('#6d7177'), {out: true});
    for (let k = 0; k < 8; k++) mesh(add(netN, node([x < 0 ? 0 : 9, 9, 3.25 - k * 0.106], [0, 0, 0], [0.013, 0.013, 0.106])), GEO.tube, hexRgb(k % 2 ? '#f4f2ee' : '#d83a34'));
  }
  const band = add(netN, node([4.5, 9, 2.43], [0, 0, 0], [10.6, 0.04, 0.07])); mesh(band, GEO.box, hexRgb('#f7f6f2'));
  const cord = add(netN, node([4.5, 9, 1.45], [0, 0, 0], [10.6, 0.02, 0.02])); mesh(cord, GEO.box, hexRgb('#e8e4dc'));

  // ---------------------------------------------------------------- players
  const FIG = 1.42; // larger than life, like the 2D tokens, so they read well from this far camera
  // ---------------------------------------------------------------- bodies: smooth parts with muscles, clothes as shells over them
  const GC = {}; const geo = (key, make) => GC[key] || (GC[key] = upload(make()));
  // [share of the bone, width, depth, shift forward]; torso rings [height, width, depth, 0, shift forward]
  const BODY = {
    uarm: [[-0.1, 0.03], [-0.05, 0.056], [0, 0.064], [0.25, 0.067], [0.55, 0.059], [0.85, 0.051], [1, 0.047], [1.08, 0.03]],
    farm: [[-0.08, 0.03], [-0.03, 0.046], [0, 0.05], [0.22, 0.055], [0.6, 0.045], [0.95, 0.036], [1, 0.035], [1.06, 0.022]],
    thigh: [[-0.08, 0.05], [-0.03, 0.09], [0, 0.098], [0.3, 0.095], [0.7, 0.076], [0.95, 0.063], [1, 0.062], [1.06, 0.04]],
    shin: [[-0.07, 0.04], [-0.02, 0.06], [0, 0.064], [0.18, 0.068, 0.074, -0.014], [0.45, 0.058, 0.062, -0.008], [0.85, 0.043], [1, 0.04], [1.05, 0.026]],
    hand: [[-0.12, 0.014, 0.03], [0, 0.023, 0.044], [0.35, 0.025, 0.05], [0.7, 0.023, 0.046], [0.95, 0.017, 0.032], [1.06, 0.007, 0.012]],
    shoe: [[-0.1, 0.03, 0.026, 0.026], [0, 0.05, 0.044, 0.044], [0.25, 0.056, 0.048, 0.048], [0.6, 0.056, 0.04, 0.04], [0.85, 0.048, 0.03, 0.03], [0.97, 0.03, 0.02, 0.02], [1.02, 0.012, 0.01, 0.01]],
    chest: [[0.24, 0.02, 0.02], [0.232, 0.08, 0.066], [0.21, 0.165, 0.098, 0, -0.004], [0.175, 0.21, 0.118], [0.11, 0.212, 0.128, 0, 0.008], [0.03, 0.2, 0.124, 0, 0.01], [-0.07, 0.178, 0.114], [-0.16, 0.16, 0.106], [-0.23, 0.162, 0.108], [-0.29, 0.168, 0.11], [-0.33, 0.17, 0.112]],
    pelvis: [[0.17, 0.14, 0.098], [0.1, 0.163, 0.108], [0.02, 0.172, 0.114], [-0.06, 0.168, 0.112, 0, -0.004], [-0.11, 0.142, 0.1], [-0.15, 0.09, 0.07], [-0.175, 0.03, 0.03]],
    neck: [[0.13, 0.044, 0.048], [0.07, 0.05, 0.053], [0, 0.056, 0.058], [-0.04, 0.062, 0.062]],
    sleeveS: [[-0.1, 0.04], [-0.05, 0.072], [0, 0.08], [0.25, 0.081], [0.43, 0.086]],
    sleeveL: [[-0.1, 0.04], [-0.05, 0.072], [0, 0.079], [0.25, 0.081], [0.6, 0.074], [1, 0.066], [1.06, 0.06]],
    cuff: [[-0.08, 0.044], [-0.03, 0.064], [0, 0.066], [0.22, 0.069], [0.6, 0.062], [0.9, 0.056], [0.98, 0.058], [1.0, 0.05]],
    shorts: [[-0.08, 0.06], [-0.03, 0.104], [0, 0.112], [0.25, 0.11], [0.42, 0.116]],
    trunks: [[-0.08, 0.06], [-0.03, 0.104], [0, 0.11], [0.3, 0.112]],
    pantsT: [[-0.08, 0.06], [-0.03, 0.104], [0, 0.11], [0.3, 0.106], [0.7, 0.09], [1, 0.082], [1.06, 0.074]],
    pantsS: [[-0.06, 0.074], [0, 0.08], [0.5, 0.077], [0.93, 0.072], [1.0, 0.075], [1.02, 0.06]],
    socks: [[0.5, 0.056], [0.55, 0.064], [0.95, 0.048], [1.0, 0.046], [1.05, 0.03]],
    knee: [[-0.1, 0.05], [-0.06, 0.08], [0.1, 0.08], [0.17, 0.062]]
  };
  const SPEC = {skin: 0.1, cloth: 0.04, hair: 0.32, shoe: 0.18};
  function buildFigure(spec, opp) {
    const root = node(); root.s = [FIG, FIG, FIG];
    const sk = spec.skin, J = {}, pz = spec.puffy || 1, loc = spec.loCol;
    const part = (parent, g, p, col, x, r, s) => { const nd = add(parent, node(p, r || [0, 0, 0], s || [1, 1, 1])); mesh(nd, g, col, Object.assign({out: true, spec: SPEC.cloth}, x || {})); return nd; };
    const limb = (key, L, g, k) => geo(key + ':' + L + ':' + (g || 0) + ':' + (k || 1), () => loftG(limbRings(BODY[key], L, g, k), 22));
    J.hips = add(root, node([0, 0, 0.96]));
    J.spine = add(J.hips, node([0, 0, 0.06]));
    J.chest = add(J.spine, node([0, 0, 0.3]));
    // torso: the shirt carries the chest of the picture (front half, mirrored onto the back); bare chests show the picture's skin
    const shirtG = geo('shirt:' + pz, () => loftG(grownRings(BODY.chest, 0.004, pz), 30, {uvf: a => torsoUV(a)}));
    J.torsoMesh = part(J.chest, shirtG, [0, 0, 0], spec.k === 'bare' ? sk : spec.main, {spec: spec.k === 'bare' ? SPEC.skin : SPEC.cloth}).meshes[0];
    // hips: shorts, swim trunks, trousers or the robe down to the ankles
    part(J.hips, geo('pelvis', () => loftG(grownRings(BODY.pelvis, 0.008), 26)), [0, 0, 0], spec.lo === 'robe' ? spec.main : loc);
    if (spec.lo === 'robe') part(J.hips, GEO.robe, [0, 0, 0.06], spec.main, {two: true, col2: shade(spec.main, 0.6)}, null, [0.205, 0.15, 0.9]);
    if (spec.k === 'yukata' || spec.k === 'cloak') part(J.spine, geo('sash', () => loftG([[0.06, 0.18, 0.122], [0.0, 0.176, 0.12], [-0.06, 0.178, 0.122]], 26)), [0, 0, 0], spec.k === 'yukata' ? shade(spec.sec, 0.75) : shade(spec.main, 0.8));
    if (spec.towel) part(J.chest, geo('towel', () => loftG([[0.25, 0.08, 0.075], [0.22, 0.17, 0.12], [0.17, 0.215, 0.135], [0.12, 0.22, 0.14]], 26)), [0, 0, 0], spec.towel);
    if (spec.tie) part(J.chest, GEO.box, [0, 0.13 * pz + 0.005, 0.08], spec.tie, {}, [0.1, 0, 0], [0.045, 0.012, 0.26]);
    if (spec.strap) part(J.chest, GEO.box, [0, 0, -0.02], spec.strap, {}, [0, 0.78, 0], [0.045, 0.27 * pz, 0.78]);
    if (spec.apron) part(J.spine, GEO.box, [0, 0.135, -0.1], spec.apron, {}, [0.07, 0, 0], [0.3, 0.018, 0.72]);
    if (spec.cape) part(J.chest, GEO.cape, [0, -0.01, 0.23], spec.cape[0], {two: true, col2: spec.cape[1]}, null, [0.24, 0.17, 1.2]);
    // neck and head (built after the head picture in dress())
    J.neck = add(J.chest, node([0, 0, 0.21]));
    part(J.neck, geo('neck', () => loftG(BODY.neck, 18)), [0, 0, 0], sk, {spec: SPEC.skin});
    J.head = add(J.neck, node([0, 0.012, 0.075]));
    buildHead(J, spec, null);
    // arms: smooth upper and lower arm with muscles, a hand, sleeves as shells
    const arm = side => {
      const sg = side === 'L' ? -1 : 1, sh = add(J.chest, node([0.215 * sg * pz, 0, 0.17])), el = add(sh, node([0, 0, -0.29])), wr = add(el, node([0, 0.004, -0.265]));
      J['s' + side] = sh; J['e' + side] = el;
      const longS = spec.sl === 'long', wide = spec.sl === 'wide', short = spec.sl === 'short';
      part(sh, limb('uarm', 0.29), [0, 0, 0], longS || wide || !spec.bareArms && !short ? (longS || wide ? spec.sleeve : sk) : sk, {spec: SPEC.skin});
      part(el, limb('farm', 0.265), [0, 0, 0], longS ? spec.sleeve : sk, {spec: SPEC.skin});
      if (short) part(sh, limb('sleeveS', 0.29, 0, pz), [0, 0, 0], spec.sleeve);
      if (longS) { part(sh, limb('sleeveL', 0.29, 0, pz), [0, 0, 0], spec.sleeve); part(el, limb('cuff', 0.265, 0, pz), [0, 0, 0], spec.sleeve); }
      if (wide) part(sh, GEO.robe, [0, 0, 0.02], spec.sleeve, {two: true, col2: shade(spec.sleeve, 0.6)}, null, [0.09, 0.09, 0.52]);
      part(wr, limb('hand', 0.12), [0, 0, 0], sk, {spec: SPEC.skin}, [0, 0, side === 'L' ? 0.3 : -0.3]);
    };
    arm('L'); arm('R');
    // legs: thigh and shin with muscles, socks, knee pads, shoes; shorts or trousers as shells
    const leg = side => {
      const sg = side === 'L' ? -1 : 1, hp = add(J.hips, node([0.098 * sg, 0, -0.06])), kn = add(hp, node([0, 0, -0.46]));
      J['h' + side] = hp; J['k' + side] = kn;
      const pants = spec.lo === 'pants', robe = spec.lo === 'robe';
      // under a robe the legs wear its colour, so a bent knee never shows bare skin through it
      const legCol = robe ? shade(spec.main, 0.75) : sk;
      part(hp, limb('thigh', 0.46), [0, 0, 0], legCol, {spec: SPEC.skin});
      part(kn, limb('shin', 0.44), [0, 0, 0], legCol, {spec: SPEC.skin});
      if (spec.lo === 'shorts') part(hp, limb('shorts', 0.46), [0, 0, 0], loc);
      if (spec.lo === 'trunks') part(hp, limb('trunks', 0.46), [0, 0, 0], loc);
      if (pants) { part(hp, limb('pantsT', 0.46), [0, 0, 0], loc); part(kn, limb('pantsS', 0.44), [0, 0, 0], loc); }
      if (spec.lo === 'shorts') { part(kn, limb('socks', 0.44), [0, 0, 0], hexRgb('#f3f3f5')); part(kn, limb('knee', 0.44), [0, 0, 0], hexRgb('#2a2b30')); }
      const shoe = spec.lo === 'trunks' ? sk : robe ? hexRgb('#3a2e26') : pants ? hexRgb('#2b2c31') : hexRgb('#f4f4f6');
      part(kn, limb('shoe', 0.27), [0, -0.06, -0.47], shoe, {spec: SPEC.shoe}, [Math.PI / 2, 0, 0]);
    };
    leg('L'); leg('R');
    return {root, J, spec, opp: !!opp, pose: Object.assign({}, READY), clip: null, home: [4.5, 14], yaw: 0, pos: [4.5, 14], from: [4.5, 14], to: [4.5, 14], walk: 0, aura: 0, alive: true};
  }
  // ---------------------------------------------------------------- heads: modelled, after the version's head picture (no pasted pictures)
  const HEADR = [[0.242, 0.012, 0.014, 0, -0.004], [0.236, 0.046, 0.054, 0, -0.008], [0.218, 0.07, 0.082, 0, -0.008], [0.19, 0.083, 0.096, 0, -0.006], [0.16, 0.089, 0.102, 0, -0.003], [0.13, 0.09, 0.103, 0, 0],
    [0.1, 0.088, 0.101, 0, 0.003], [0.07, 0.081, 0.095, 0, 0.006], [0.045, 0.069, 0.084, 0, 0.01], [0.022, 0.051, 0.067, 0, 0.016], [0.007, 0.029, 0.041, 0, 0.022], [0.0, 0.01, 0.016, 0, 0.026]];
  const skullAt = z => { // width and depth of the skull at a height
    if (z >= HEADR[0][0]) return [0, 0]; if (z <= 0) return [0.01, 0.016];
    for (let i = 0; i < HEADR.length - 1; i++) { const a = HEADR[i], b = HEADR[i + 1]; if (z <= a[0] && z >= b[0]) { const t = (a[0] - z) / (a[0] - b[0]); return [a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; } }
    return [0.09, 0.103];
  };
  const headG = geo('head', () => loftG(HEADR, 30, {a0: Math.PI}));
  // short hair as the default (opponents, pictures that cannot be read)
  const DEFAULT_ROWS = (() => { const r = []; for (let z = 0.262; z >= 0.07; z -= 0.012) { const [w] = skullAt(Math.min(0.24, z)); const ww = Math.max(0.03, w) + 0.012; r.push({z, l: -ww, r: ww, fl: z < 0.168 ? -0.062 : null, fr: z < 0.168 ? 0.062 : null}); } return r; })();
  function hairGeo(rows) {
    const rings = [];
    const top = rows[0];
    rings.push([top.z + 0.012, 0.004, 0.004, 0, -0.012]);
    for (const w of rows) {
      const [srx, sry] = skullAt(w.z), rx = Math.max((w.r - w.l) / 2, srx + 0.009), cx = Math.max(-0.03, Math.min(0.03, (w.l + w.r) / 2));
      rings.push([w.z, rx, Math.max(sry + 0.013, rx * 0.96), cx, -0.012]);
    }
    const nR = rings.length;
    return loftG(rings, 30, {shape: (a, j, x, y, z) => {
      if (j === 0) return null;
      const w = rows[j - 1], c = Math.cos(a);
      if (z < 0.004 && c > -0.3) return [x * 0.45, y * 0.45];            // below the chin only at the back and the sides
      if (w.fl != null && c > 0.05 && x > w.fl * 1.06 && x < w.fr * 1.06) return [x * 0.78, y * 0.72]; // the face stays free
      return null;
    }});
  }
  function hairCanvas(c) {
    const cv2 = cv(16, 128), x = cv2.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 128), hc = (k, a) => `rgba(${Math.round(Math.min(255, c[0] * 255 * k))},${Math.round(Math.min(255, c[1] * 255 * k))},${Math.round(Math.min(255, c[2] * 255 * k))},${a == null ? 1 : a})`;
    g.addColorStop(0, hc(1.12)); g.addColorStop(0.22, hc(1.0)); g.addColorStop(0.3, hc(1.32)); g.addColorStop(0.36, hc(1.0)); g.addColorStop(1, hc(0.68));
    x.fillStyle = g; x.fillRect(0, 0, 16, 128); return cv2;
  }
  // the face painted onto the head: big anime eyes in the colour of the picture, brows in the hair colour, nose and mouth
  function faceCanvas(skin, hair, eye) {
    const W = 512, H = 256, c = cv(W, H), x = c.getContext('2d'), rgb = (k, f) => `rgb(${Math.round(Math.min(255, k[0] * 255 * (f || 1)))},${Math.round(Math.min(255, k[1] * 255 * (f || 1)))},${Math.round(Math.min(255, k[2] * 255 * (f || 1)))})`;
    x.fillStyle = rgb(skin); x.fillRect(0, 0, W, H);
    const cxF = W / 2, ey = H * 0.545;
    for (const sgn of [-1, 1]) {
      const ex = cxF + sgn * W * 0.075;
      x.fillStyle = '#fbf8f4'; x.beginPath(); x.ellipse(ex, ey, W * 0.03, H * 0.06, 0, 0, Math.PI * 2); x.fill();
      x.fillStyle = rgb(eye); x.beginPath(); x.ellipse(ex - sgn * W * 0.004, ey + H * 0.006, W * 0.022, H * 0.052, 0, 0, Math.PI * 2); x.fill();
      x.fillStyle = rgb(eye, 0.45); x.beginPath(); x.ellipse(ex - sgn * W * 0.004, ey + H * 0.01, W * 0.011, H * 0.028, 0, 0, Math.PI * 2); x.fill();
      x.fillStyle = 'rgba(255,255,255,.9)'; x.beginPath(); x.ellipse(ex - sgn * W * 0.01, ey - H * 0.022, W * 0.006, H * 0.013, 0, 0, Math.PI * 2); x.fill();
      x.strokeStyle = '#231b19'; x.lineWidth = H * 0.022; x.lineCap = 'round'; x.beginPath(); x.ellipse(ex, ey + H * 0.01, W * 0.034, H * 0.064, 0, Math.PI * 1.08, Math.PI * 1.92); x.stroke();
      x.strokeStyle = rgb(hair, 0.85); x.lineWidth = H * 0.016; x.beginPath(); x.moveTo(ex - W * 0.03, ey - H * 0.1 - sgn * 0); x.quadraticCurveTo(ex, ey - H * 0.125, ex + W * 0.03, ey - H * 0.105); x.stroke();
    }
    x.strokeStyle = rgb(skin, 0.78); x.lineWidth = H * 0.012; x.beginPath(); x.moveTo(cxF + W * 0.006, H * 0.66); x.lineTo(cxF + W * 0.012, H * 0.73); x.stroke();
    x.strokeStyle = '#8c4a43'; x.lineWidth = H * 0.012; x.beginPath(); x.moveTo(cxF - W * 0.018, H * 0.83); x.quadraticCurveTo(cxF, H * 0.845, cxF + W * 0.018, H * 0.83); x.stroke();
    x.fillStyle = 'rgba(240,120,110,.18)'; for (const sgn of [-1, 1]) { x.beginPath(); x.ellipse(cxF + sgn * W * 0.08, H * 0.68, W * 0.025, H * 0.035, 0, 0, Math.PI * 2); x.fill(); }
    return c;
  }
  // strands on top of the hair volume: long and standing for spiky or voluminous hair (silhouette far above or beside the skull),
  // short and falling for flat hair; a fringe over the forehead
  const clumpG = geo('clump', () => tubeG(8, 1, 0.06, false));
  function hairClumps(H, rows, hair, htex, seedId) {
    const topZ = rows[0].z, wide = Math.max(0, ...rows.map(w => (w.r - w.l) / 2 - skullAt(Math.min(0.24, w.z))[0]));
    const spiky = Math.max(0, Math.min(1, (topZ - 0.27) / 0.06 + (wide - 0.02) / 0.08));
    let seed = (seedId * 7919) % 2147483646 + 1; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const put = (p, d, L, t) => {
      const l = Math.hypot(d[0], d[1], d[2]) || 1, dx = d[0] / l, dy = d[1] / l, dz = d[2] / l, th = Math.acos(Math.max(-1, Math.min(1, -dz))), ph = Math.atan2(-dx, dy);
      const n2 = add(H, node(p, [th, 0, ph], [t, t, L])); const m = mesh(n2, clumpG, hair, {out: true, spec: SPEC.hair}); m.tex = htex;
    };
    for (let k = 0; k < 30; k++) {
      const a = rnd() * Math.PI * 2, el = 0.15 + rnd() * 1.25, c = Math.cos(a);
      if (c > 0.35 && el < 0.95) continue; // the face stays free
      const ce = Math.cos(Math.min(1.45, el)), se = Math.sin(Math.min(1.45, el));
      const p = [Math.sin(a) * ce * 0.095, c * ce * 0.105 - 0.014, 0.125 + se * (topZ - 0.13) * 0.92];
      const out = [Math.sin(a) * ce, c * ce, se], fall = 1 - spiky;
      const d = [out[0], out[1] - 0.25 * fall, out[2] * (0.35 + 0.65 * spiky) - 0.9 * fall];
      put(p, d, 0.045 + 0.07 * spiky + rnd() * 0.035, 0.02 + rnd() * 0.009);
    }
    // fringe: strands from the front edge of the hair falling over the forehead
    for (let k = -2; k <= 2; k++) put([k * 0.024, 0.075, 0.205], [k * 0.15, 0.55, -1], 0.05 + 0.025 * (1 - Math.abs(k) / 2), 0.017);
  }
  // extras that the picture shows on the head
  const HEADX = {5701: {goggles: '#86d0ee'}, 5204: {goggles: '#cdd5db'}, 5501: {hood: 'main', skull: true}, 6102: {hood: '#f3f3f4'}, 6101: {hat: '#25222c', glasses: true},
    1111: {glasses: true}, 1141: {glasses: true}, 5301: {glasses: true}, 5502: {band: '#3b3b42'}, 5507: {band: '#f2f2f2'}};
  function buildHead(J, spec, info) {
    if (J.headN) J.head.kids = J.head.kids.filter(k => k !== J.headN);
    const H = J.headN = add(J.head, node([0, 0, -0.01], [0, 0, 0], [1.24, 1.24, 1.24]));
    const skin = (info && info.skin) || spec.skin, hair = (info && info.hair) || spec.hair, eye = (info && info.eye) || [0.24, 0.17, 0.14];
    const face = add(H, node()); const fm = mesh(face, headG, skin, {out: true, spec: SPEC.skin}); fm.tex = tex(faceCanvas(skin, hair, eye));
    for (const sg of [-1, 1]) { const e = add(H, node([sg * 0.087, -0.004, 0.1], [0, 0, 0], [0.014, 0.024, 0.031])); mesh(e, GEO.sph, skin, {out: true, spec: SPEC.skin}); }
    const x = HEADX[spec.id] || {};
    const rows = info && info.rows && info.rows.length > 6 && !x.hood && !x.hat ? info.rows : DEFAULT_ROWS;
    const hm = mesh(add(H, node()), upload(hairGeo(rows)), hair, {out: true, spec: SPEC.hair}); hm.tex = tex(hairCanvas(hair));
    if (!x.hood && !x.hat) hairClumps(H, rows, hair, hm.tex, spec.id || 7);
    const ring = (z, h, r, col) => { const n2 = add(H, node()); mesh(n2, upload(loftG([[z + h / 2, r, r * 1.12, 0, -0.008], [z - h / 2, r, r * 1.12, 0, -0.008]], 30)), hexRgb(col), {out: true, spec: 0.2}); };
    if (x.band) ring(0.18, 0.03, 0.103, x.band);
    if (x.goggles) { ring(0.18, 0.028, 0.105, '#2c3e52'); for (const sg of [-1, 1]) { const g2 = add(H, node([sg * 0.043, 0.104, 0.19], [0, 0, 0], [0.037, 0.02, 0.027])); mesh(g2, GEO.sph, hexRgb(x.goggles), {out: true, spec: 0.6}); } }
    if (x.glasses) for (const sg of [-1, 1]) { const g2 = add(H, node([sg * 0.034, 0.1, 0.112], [Math.PI / 2, 0, 0], [0.024, 0.017, 0.006])); mesh(g2, GEO.tube, hexRgb('#2a2a30'), {out: false, spec: 0.3}); }
    if (x.hood) {
      const hc = x.hood === 'main' ? spec.main : hexRgb(x.hood);
      const rws = DEFAULT_ROWS.map(w => Object.assign({}, w, {l: w.l - 0.03, r: w.r + 0.03, fl: w.fl != null ? w.fl - 0.004 : (w.z < 0.2 ? -0.066 : null), fr: w.fr != null ? w.fr + 0.004 : (w.z < 0.2 ? 0.066 : null)}));
      for (let z = 0.06; z >= -0.06; z -= 0.02) rws.push({z, l: -0.12, r: 0.12, fl: z > 0 ? -0.06 : null, fr: z > 0 ? 0.06 : null});
      mesh(add(H, node([0, 0, 0.02])), upload(hairGeo(rws)), hc, {out: true, two: true, col2: shade(hc, 0.5), spec: 0.05});
      if (x.skull) { const sN = add(H, node([-0.075, 0.03, 0.25], [0, 0, 0], [0.04, 0.034, 0.048])); mesh(sN, GEO.sph, hexRgb('#f1efe8'), {out: true, spec: 0.2}); for (const sg of [-1, 1]) { const ey = add(H, node([-0.075 + sg * 0.014, 0.06, 0.252], [0, 0, 0], [0.009, 0.006, 0.011])); mesh(ey, GEO.sph, hexRgb('#1d1b20')); } }
    }
    if (x.hat) { const hb = add(H, node([0, -0.005, 0.2], [-0.12, 0.1, 0], [0.2, 0.2, 0.012])); mesh(hb, GEO.tube, hexRgb(x.hat), {out: true}); const hc2 = add(H, node([0.0, -0.02, 0.5], [-0.25, 0.12, 0], [0.11, 0.11, 0.3])); mesh(hc2, geo('hatcone', () => tubeG(20, 0.04, 1, true)), hexRgb(x.hat), {out: true}); }
  }
  function applyPose(F, pose, t) {
    const J = F.J, d = D2R;
    J.spine.r = [-pose.lean * d, 0, pose.tw * d];
    J.sL.r = [pose.sL[0] * d, pose.sL[1] * d, 0]; J.sR.r = [pose.sR[0] * d, -pose.sR[1] * d, 0];
    J.eL.r = [pose.eL * d, 0, 0]; J.eR.r = [pose.eR * d, 0, 0];
    J.hL.r = [pose.hL * d, 0, 0]; J.hR.r = [pose.hR * d, 0, 0];
    J.kL.r = [-pose.kL * d, 0, 0]; J.kR.r = [-pose.kR * d, 0, 0];
    // the feet stay on the floor: hip height from the more stretched leg
    const leg = (h, k) => 0.46 * Math.cos(h * d) + 0.47 * Math.cos((h - k) * d);
    J.hips.p[2] = 0.06 + Math.max(leg(pose.hL, pose.kL), leg(pose.hR, pose.kR)) + 0.035;
    F.root.p = [F.pos[0], F.pos[1], Math.max(-0.5, pose.z)];
    F.root.r = [0, 0, F.yaw];
    // a rigged model turns its bones like the joints above; a model without rig leans and turns about the hips and gets lower
    // when the legs bend
    if (F.glb && F.glb.skin) rigPose(F.glb.skin.rig, pose, F.glb.skin.M);
    else if (F.glb) { F.glb.piv.r = [-pose.lean * d * 0.8, 0, MIR * pose.tw * d]; F.glb.lift.s = [1, 1, Math.max(0.78, Math.min(1.03, J.hips.p[2] / 0.99))]; }
  }
  // textures from the pictures, loaded when a player comes on
  const half = HFH.HALF;
  function dress(F, p) {
    const sp = F.spec;
    const hu = HFH.imgUrl && HFH.imgUrl('head', p.id);
    if (hu) loadImg(hu).then(im => { if (!S.alive || !F.alive) return; try { const info = analyzeHead(im); if (info) buildHead(F.J, sp, info); } catch (e) { /* a picture from file:// cannot be read */ } }).catch(() => {});
    const m = half && half.map[p.id];
    if (m && sp.crop) loadImg(half.base + half.atl[m[0]][0]).then(im => { if (!S.alive || !F.alive) return; try { F.J.torsoMesh.tex = tex(chestCanvas(im, m, sp.crop, sp.tx)); } catch (e) { /* see above */ } }).catch(() => {});
  }
  // the TRELLIS models (m3d_glb.js, 03.11.2026): one textured mesh per character version, made from its full-body picture and
  // loaded from models/mNN.json next to the page. Since 05.11.2026 they carry a skeleton: arms, legs and the back move with every
  // action (rigPose). A model without one leans, turns, crouches and jumps as a whole. Without the file (the page opened from disk,
  // a version without a model, a browser without DecompressionStream) the built figure stays.
  function attachGLB(F, id) {
    if (o.glb === false) return;
    // a version without its own model from the game (the SP versions, the practice ones) plays like in the game in its school's
    // jersey: with the model of its base version (o.baseOf, play.js). The game's figures 9001-9304 are only other jerseys and bibs
    const A = HFH.M3D_ANIM, game = A && A.models;
    if (game && game.indexOf(+id) < 0 && o.baseOf) { const b = o.baseOf(+id); if (b && game.indexOf(+b) >= 0) id = b; }
    const job = loadGLB(id); if (!job) return;
    // the built figure stays hidden while the model loads (08.11.2026: it showed for a moment before the game's model); it comes
    // back only when no model can be loaded
    F.J.hips.vis = false;
    job.then(m => {
      if (!S.alive || !F.alive || F.glb) return;
      const n = m.pos.length / 3, Pn = new Float32Array(n * 3), G = HFH.M3D_GLB;
      // glTF: y up, the model looks to +z, its longest side 1, centred; here: z up, the figure looks to +y, its lowest point on
      // the floor. Its height becomes GLB_H, or a share of it for a sitting, kneeling or crouching model (fit, glb_pack.py):
      // otherwise Hirugami WS on his bench or Kunimi SpF sitting on the floor would be as tall as a standing player
      let y0 = Infinity, y1 = -Infinity; for (let i = 1; i < n * 3; i += 3) { const y = m.pos[i]; if (y < y0) y0 = y; if (y > y1) y1 = y; }
      // every player at his height from the game (playerlist, src/m3d_height.js; 11.11.2026): GLB_H stands for 1.80 m. Before,
      // all were GLB_H tall, so Nishinoya (159 cm) stood as tall as Asahi (185 cm), with his head and short legs blown up to it
      const hm = HFH.M3D_HEIGHT && +HFH.M3D_HEIGHT[id], hk = hm > 1300 && hm < 2200 ? hm / 1800 : 1;
      const H = GLB_H * hk * ((!m.k && G.fit && +G.fit[id]) || 1) / Math.max(0.3, y1 - y0);
      for (let i = 0; i < n; i++) { Pn[i * 3] = -MIR * m.pos[i * 3] * H; Pn[i * 3 + 1] = m.pos[i * 3 + 2] * H; Pn[i * 3 + 2] = (m.pos[i * 3 + 1] - y0) * H; }
      // a mirrored model: its triangles run the other way round, else its normals (and the outline) would point inwards
      const idx = m.idx.slice(); if (MIR < 0) for (let i = 0; i + 2 < idx.length; i += 3) { const v = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = v; }
      if (m.k) {
        const bp = new Float32Array(NB * 3);
        // the game's skeleton fitted to this mesh (src/m3d_kfix.js, 12.11.2026): before, the joints of the small players sat in the
        // neck and on the thighs (the arms turned about the neck, the head sank between the shoulders), those of the tall ones too low
        const kf = HFH.M3D_KFIX && HFH.M3D_KFIX[id], ka = kf ? kf[0] : 1, kb = kf ? kf[1] : 0, kx = kf ? kf[2] : 1;
        for (let k = 0; k < NB; k++) { bp[k * 3] = -MIR * m.k[k * 3] * kx * H; bp[k * 3 + 1] = m.k[k * 3 + 2] * kx * H; bp[k * 3 + 2] = (m.k[k * 3 + 1] * ka + kb - y0) * H; }
        const skin = {rig: rigPrepare(bp), M: new Float32Array(NB * 12)};
        rigPose(skin.rig, F.pose && F.pose.sL ? F.pose : READY, skin.M);
        const g = upload({pos: Pn, nrm: rigNormals(Pn, idx, m.pc, m.pt), uv: m.uv, idx, j: m.j, w: m.w, col: m.col, colN: 4});
        const ms = mesh(add(F.root, node()), g, [1, 1, 1], {tex: tex(m.bmp), out: true, spec: 0.05}); ms.skin = skin;
        F.J.hips.vis = false; // the built figure keeps its poses for the animation, but is not drawn any more
        F.glb = {skin, game: animModel(id), id};
        return;
      }
      const g = upload({pos: Pn, nrm: glbNormals(Pn, idx), uv: m.uv, idx});
      const lift = add(F.root, node([0, 0, 0])), piv = add(lift, node([0, 0, 0.96])), body = add(piv, node([0, 0, -0.96]));
      mesh(body, g, [1, 1, 1], {tex: tex(m.bmp), out: true, spec: 0.05});
      F.J.hips.vis = false; // the built figure keeps its poses for the animation, but is not drawn any more
      F.glb = {lift, piv};
    }).catch(() => { if (F.alive && !F.glb) F.J.hips.vis = true; });
  }
  const OPP_SPEC = {k: 'jersey', sl: 'short', lo: 'shorts', skin: hexRgb('#efc9a4'), hair: hexRgb('#2a2422'), main: hexRgb('#f2c230'), sec: hexRgb('#2a2b30'), acc: hexRgb('#2a2b30'), sleeve: hexRgb('#f2c230'), bareArms: false, loCol: hexRgb('#2a2b30'), puffy: 1};
  const oppHair = ['#2a2422', '#5a3e2b', '#c99b5a', '#1c1a1a', '#3a2d24', '#e6e2da'];
  for (let s = 1; s <= 6; s++) {
    const F = buildFigure(Object.assign({}, OPP_SPEC, {hair: hexRgb(oppHair[s - 1])}), true);
    F.slot = s; F.yaw = 0; const c = o.OPP[s]; F.home = c.slice(); F.pos = c.slice(); F.from = c.slice(); F.to = c.slice();
    add(scene, F.root); S.opp.push(F);
  }
  // the opponents as the game's models (06.11.2026, the user: the opponents as models from the game): o.oppIds, the six of the school
  // that the simulator names for the opponent's specialty, by slot (play.js OPP_MODELS); without one the built figures stay
  for (const F of S.opp) { const id = o.oppIds && o.oppIds[F.slot]; if (id) attachGLB(F, id); }
  // the referee on his stand at the far post (test, 02.11.2026: "an dem Netz ein Schiedsrichter"): white shirt with a dark tie, dark
  // trousers; after every point he raises the arm on the side of the team that won it (that team serves next)
  const REF = buildFigure({k: 'jersey', sl: 'short', lo: 'pants', skin: hexRgb('#e9c4a0'), hair: hexRgb('#1d1a19'), main: hexRgb('#f5f5f2'), sec: hexRgb('#2a2b30'), acc: hexRgb('#2a2b30'),
    sleeve: hexRgb('#f5f5f2'), bareArms: false, loCol: hexRgb('#22252b'), puffy: 1, tie: hexRgb('#22252b')}, false);
  REF.pos = [-1.85, 9]; REF.yaw = -Math.PI / 2; REF.sig = null; add(scene, REF.root);
  // his own model in the players' style (id 9000 in m3d_glb.js, rigged like them) takes the place of the built figure
  attachGLB(REF, 9000);
  const REF_POSE = Object.assign({}, READY, {lean: 2, hL: 0, hR: 0, kL: 2, kR: 2, sL: [6, 8], sR: [6, 8], eL: 14, eR: 14, z: 1.12}), refPose = Object.assign({}, REF_POSE);
  function refStep(now) {
    const rp = Object.assign(refPose, REF_POSE); rp.sL = REF_POSE.sL.slice(); rp.sR = REF_POSE.sR.slice();
    const sg = REF.sig;
    if (sg) {
      const t = (now - sg.t0) / 1600;
      if (t >= 1) REF.sig = null;
      else { const k = Math.min(1, t * 5) * Math.min(1, (1 - t) * 4); if (sg.us) { rp.sL = [8, 8 + 86 * k]; rp.eL = 14 - 12 * k; } else { rp.sR = [8, 8 + 86 * k]; rp.eR = 14 - 12 * k; } }
    }
    applyPose(REF, rp, 0);
  }

  // ---------------------------------------------------------------- the hall from the game (loadHall), once it has loaded
  // floor: the floor, flat: the lines and the window light on it, solid: the rest, see: the see-through nets. All share one vertex
  // buffer (UVs, normals, points, lightmap UVs one after the other) and one index buffer; low: what the floor mirrors (below 3 m).
  const H = {ready: false, exp: 1, floor: [], flat: [], solid: [], see: [], low: [], info: {}};
  function buildHall(d) {
    const js = d.js, n = js.n, buf = d.buf, ni = js.t * 3;
    if (buf.byteLength < n * 22 + ni * 2) return;
    H.vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, H.vb); gl.bufferData(gl.ARRAY_BUFFER, new Uint8Array(buf, 0, n * 22), gl.STATIC_DRAW);
    H.ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, H.ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(buf, n * 22, ni), gl.STATIC_DRAW);
    const texs = d.bmps.map(b => tex(b, true)), b = js.b, pz = new Uint16Array(buf, n * 12, n * 3);
    H.n = n; H.b0 = [b[0], b[1], b[2]]; H.b1 = [b[3] - b[0], b[4] - b[1], b[5] - b[2]]; H.lm = js.lmap >= 0 ? texs[js.lmap] : null;
    let v0 = 0, i0 = 0;
    for (const [mi, lm, nv, nix] of js.g) {
      const m = js.mats[mi];
      let zmin = 1e9; for (let v = v0; v < v0 + nv; v++) zmin = Math.min(zmin, pz[v * 3 + 2]);
      const g = {m, v0, i0, ni: nix, tex: m.tex >= 0 ? texs[m.tex] : null, col: m.col, mode: lm && H.lm ? 2 : m.unlit ? 0 : 1, cull: m.cull === 2};
      v0 += nv; i0 += nix;
      if (m.role === 'floor') H.floor.push(g);
      else if (m.role === 'lines' || m.role === 'patch') H.flat.push(g);
      else if (m.role === 'net') continue;
      else if (m.blend) H.see.push(g);
      else { H.solid.push(g); if (b[2] + zmin / 65535 * H.b1[2] < 3) H.low.push(g); }
    }
    H.info = js.info || {};
    // the page's own gym goes; the far side's spectators onto the hall's gallery, the referee onto its stand
    gymN.vis = false; crowdE.vis = false;
    crowdN.p = [HALL.gallery[0] - HW.x0, 0, HALL.gallery[1] - (HW.g + 0.32)];
    if (H.info.posts) netPosts.vis = false;
    const st = H.info.stand; if (st) { REF.pos = [(st[0] + st[3]) / 2, (st[1] + st[4]) / 2]; REF_POSE.z = HALL.refZ; }
    H.mirX = o.hallMirror !== false; // the near half as the far half's mirror picture (12.11.2026)
    H.ready = true;
  }
  if (PH && o.hall !== false) { const job = loadHall(); if (job) job.then(d => { if (S.alive && !S.lost) buildHall(d); }).catch(() => {}); }
  // the game's hall has no near wall (the game's camera never looks that way), but the flight at the start and some lenses do
  // (the user's picture, 12.11.2026: "die Halle ist links nicht zu"): the far half of the hall is drawn a second time, mirrored
  // across the court's long middle line, and stands for the near half; the hall's own near half is cut off there. The floor and
  // the lines stay as they are. side: 0 the whole list as it is (floor, lines), 1 far half + its mirror picture.
  function drawHall(list, vp, alpha, mirror, side) {
    // a lens outside the mirrored near wall (the long lens at the start stands far out on that side) sees the hall as it is
    if (side && H.mirX && EYE[0] < 2 * HALL.xm - H.b0[0] - 0.3) { drawHallP(list, vp, alpha, mirror, 1, false); drawHallP(list, vp, alpha, mirror, -1, true); }
    else drawHallP(list, vp, alpha, mirror, 0, false);
  }
  function drawHallP(list, vp, alpha, mirror, clip, mx) {
    const u = PH.u, a = PH.a, n = H.n;
    mirror = !!mirror !== !!mx;
    gl.useProgram(PH.p);
    if (u.uClip) gl.uniform1f(u.uClip, clip); if (u.uXm) gl.uniform1f(u.uXm, HALL.xm); if (u.uXmV) gl.uniform1f(u.uXmV, HALL.xm); if (u.uMirX) gl.uniform1f(u.uMirX, mx ? 1 : 0);
    gl.uniformMatrix4fv(u.uVP, false, vp); gl.uniform3fv(u.uB0, H.b0); gl.uniform3fv(u.uB1, H.b1); gl.uniform3fv(u.uLight, LIGHT);
    gl.uniform1f(u.uExp, H.exp); gl.uniform1f(u.uAlpha, alpha);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, H.lm || T.wood); gl.uniform1i(u.uLM, 1);
    gl.bindBuffer(gl.ARRAY_BUFFER, H.vb); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, H.ib);
    for (const k of ['aUv', 'aNrm', 'aPos', 'aUv1']) if (a[k] >= 0) gl.enableVertexAttribArray(a[k]);
    gl.frontFace(mirror ? gl.CCW : gl.CW); gl.cullFace(gl.BACK);
    for (const g of list) {
      if (a.aUv >= 0) gl.vertexAttribPointer(a.aUv, 2, gl.FLOAT, false, 0, g.v0 * 8);
      if (a.aNrm >= 0) gl.vertexAttribPointer(a.aNrm, 3, gl.BYTE, true, 4, n * 8 + g.v0 * 4);
      gl.vertexAttribPointer(a.aPos, 3, gl.UNSIGNED_SHORT, true, 6, n * 12 + g.v0 * 6);
      if (a.aUv1 >= 0) gl.vertexAttribPointer(a.aUv1, 2, gl.UNSIGNED_SHORT, true, 4, n * 18 + g.v0 * 4);
      gl.uniform4fv(u.uCol, g.col); gl.uniform1f(u.uMode, g.mode); gl.uniform1f(u.uUseTex, g.tex ? 1 : 0);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, g.tex || T.wood); gl.uniform1i(u.uTex, 0);
      if (g.cull) gl.enable(gl.CULL_FACE); else gl.disable(gl.CULL_FACE);
      gl.drawElements(gl.TRIANGLES, g.ni, gl.UNSIGNED_SHORT, g.i0 * 2);
    }
    gl.disable(gl.CULL_FACE); gl.frontFace(gl.CW); gl.activeTexture(gl.TEXTURE0);
    for (const k of ['aUv', 'aNrm', 'aPos', 'aUv1']) if (a[k] >= 0) gl.disableVertexAttribArray(a[k]);
  }

  // ---------------------------------------------------------------- drawing
  let lastW = 0, lastH = 0;
  function resize() {
    // at most about 4.5 million pixels, so that big screens stay smooth
    const r = full.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1, Math.sqrt(4.5e6 / Math.max(1, r.width * r.height)));
    const w = Math.max(2, Math.round(r.width * dpr)), h = Math.max(2, Math.round(r.height * dpr));
    if (w !== lastW || h !== lastH) { canvas.width = w; canvas.height = h; lastW = w; lastH = h; }
    layout();
  }
  function world(nd, parent) { trs(nd, nd.l); mmul(parent, nd.l, nd.w); for (const k of nd.kids) world(k, nd.w); }
  const bindAttr = (P, name, buf, size) => { const loc = P.a[name]; if (loc == null || loc < 0) return; if (buf) { gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 0, 0); } else gl.disableVertexAttribArray(loc); };
  function drawToon(m, outline, time) {
    const u = PT.u, g = m.g;
    gl.uniformMatrix4fv(u.uM, false, m.n.w);
    gl.uniform1f(u.uOut, 0);
    bindAttr(PT, 'aPos', g.pos, 3); bindAttr(PT, 'aNrm', g.nrm, 3); bindAttr(PT, 'aUv', g.uv, 2); bindAttr(PT, 'aCol', g.col, g.colN); bindAttr(PT, 'aPh', g.ph, 1);
    if (!g.col && PT.a.aCol >= 0) gl.vertexAttrib4f(PT.a.aCol, 1, 1, 1, 0);
    bindSkin(m);
    if (!g.ph && PT.a.aPh >= 0) gl.vertexAttrib1f(PT.a.aPh, 0);
    gl.uniform3fv(u.uCol, m.col); gl.uniform3fv(u.uCol2, m.col2 || m.col); gl.uniform1f(u.uTwo, m.two ? 1 : 0);
    gl.uniform1f(u.uUseTex, m.tex && !outline ? 1 : 0); if (m.tex) { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, m.tex); gl.uniform1i(u.uTex, 0); }
    gl.uniform1f(u.uVCol, m.vcol ? 1 : 0); gl.uniform1f(u.uBob, m.bob ? (0.12 + S.cheer) : 0); gl.uniform1f(u.uTime, time);
    gl.uniform3fv(u.uEmis, m.emis); gl.uniform1f(u.uIsOut, outline ? 1 : 0); gl.uniform1f(u.uSpec, m.spec || 0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, g.ib); gl.drawElements(gl.TRIANGLES, g.n, gl.UNSIGNED_SHORT, 0);
  }
  const drawList = [], outList = [], reflList = [];
  function collect(nd, list, outs) {
    if (!nd.vis) return;
    for (const m of nd.meshes) { list.push(m); if (outs && m.out) outs.push(m); }
    for (const k of nd.kids) collect(k, list, outs);
  }
  const flatM = m4();
  function drawFlat(texture, p, s, rz, tint, uvs, vp) {
    const nd = {p, r: Array.isArray(rz) ? rz : [0, 0, rz || 0], s}; trs(nd, flatM);
    gl.useProgram(PF.p); gl.uniformMatrix4fv(PF.u.uVP, false, vp || VP); gl.uniformMatrix4fv(PF.u.uM, false, flatM);
    gl.uniform2fv(PF.u.uUvS, uvs || [1, 1]); gl.uniform4fv(PF.u.uTint, tint || [1, 1, 1, 1]);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, texture); gl.uniform1i(PF.u.uTex, 0);
    bindAttr(PF, 'aPos', GEO.plane.pos, 3); bindAttr(PF, 'aUv', GEO.plane.uv, 2);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, GEO.plane.ib); gl.drawElements(gl.TRIANGLES, GEO.plane.n, gl.UNSIGNED_SHORT, 0);
  }
  function drawSpr(texture, c, w, h, anc, tint) {
    gl.useProgram(PS.p); gl.uniformMatrix4fv(PS.u.uV, false, V); gl.uniformMatrix4fv(PS.u.uP, false, Pm);
    gl.uniform3fv(PS.u.uC, c); gl.uniform2fv(PS.u.uSz, [w, h]); gl.uniform2fv(PS.u.uAnc, anc || [0, 0]); gl.uniform4fv(PS.u.uTint, tint || [1, 1, 1, 1]);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, texture); gl.uniform1i(PS.u.uTex, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, sprBuf); gl.enableVertexAttribArray(PS.a.aCorner); gl.vertexAttribPointer(PS.a.aCorner, 2, gl.FLOAT, false, 0, 0);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
  }
  // the ball: the game's own (src/m3d_ball.js, 07.11.2026, the user: "warum ist der ball so groß? ... den ball aus den files nehmen"),
  // as many times its real size (0.105 m) as the players are larger than life (FIG); before it was a ball of 0.3 m radius. The
  // geometry has radius 1 like the old one, the node's scale is the radius
  const BALLG = (() => {
    const B = HFH.M3D_BALL; if (!B || typeof atob !== 'function') return null;
    try {
      const n = B.n, q = new Int16Array(b64(B.pos).buffer), nq = new Int8Array(b64(B.nrm).buffer), uq = new Uint16Array(b64(B.uv).buffer);
      const pos = new Float32Array(n * 3), nrm = new Float32Array(n * 3), uv = new Float32Array(n * 2);
      for (let i = 0; i < n * 3; i++) { pos[i] = q[i] / 30000 / B.r; nrm[i] = nq[i] / 127; }
      for (let i = 0; i < n * 2; i++) uv[i] = uq[i] / 65535;
      return upload({pos, nrm, uv, idx: new Uint16Array(b64(B.idx).buffer)});
    } catch (e) { return null; }
  })();
  const BR = BALLG ? HFH.M3D_BALL.r * FIG : 0.3;
  const ballN = node([0, 0, 0], [0, 0, 0], [BR, BR, BR]); mesh(ballN, BALLG || GEO.ball, [1, 1, 1], {out: true}); ballN.meshes[0].tex = T.ball;
  if (BALLG) loadImg(HFH.M3D_BALL.tex).then(im => { if (S.alive && !S.lost) ballN.meshes[0].tex = tex(im); }).catch(() => {});
  // the page's own clock (08.11.2026): it stands still while the match waits for a decision (Choose Spiker / Blocker), like the game
  function frame(real) {
    if (!S.alive) return;
    S.raf = requestAnimationFrame(frame);
    const step_ = Math.max(0, real - (S.lastReal || real)); S.lastReal = real;
    if (S.manual) return; // a test drives the clock itself (ctl.tick)
    run(step_, S.lost);
  }
  // One clock for the match (11.11.2026): the 3D world's time (S.vnow) stands still while the player decides and runs slower in the
  // game's slow motion. play.js waits on this clock (ctl.wait) instead of on real time, so the ball, the motions and the page's
  // own steps can no longer drift apart (before: real-time waits in play.js against this clock).
  function flushWaits(all) { if (!S.waits || !S.waits.length) return; const now = S.vnow || 0, due = S.waits.filter(w => all || now >= w.t); if (!due.length) return; S.waits = S.waits.filter(w => !(all || now >= w.t)); for (const w of due) w.res(); }
  function run(step_, noDraw) {
    const stepR = o.paused && o.paused() ? 0 : Math.min(100, step_);
    let tsc = 1; if (S.slow) { if ((S.rnow || 0) >= S.slow.end) S.slow = null; else tsc = S.slow.ts; }
    S.rnow = (S.rnow || S.t0) + stepR; S.vnow = (S.vnow || S.t0) + stepR * tsc;
    flushWaits(false);
    if (S.lost) return;
    const now = S.vnow || S.t0;
    const time = (now - S.t0) / 1000, dt = Math.min(0.05, (now - (S.last || now)) / 1000); S.last = now;
    resize();
    S.cheer = Math.max(0, S.cheer - dt * 0.35);
    // animation of every player; the names in the page follow ours
    const figs = Object.values(S.figs).concat(S.opp);
    for (const F of figs) step(F, now, dt, time);
    refStep(now);
    camStep(now, S.rnow, dt, Math.min(0.05, stepR / 1000));
    if (o.onPos) for (const F of Object.values(S.figs)) o.onPos(F.id, F.pos);
    // ball
    const B = S.ball;
    if (S.hold && S.holdT === now) { B.p = S.hold.slice(); B.v = null; if (B.a) { B.a.from = S.hold.slice(); B.a.to = S.hold.slice(); B.a.h = 0; } } // a held ball leaves from where the hand lets it go
    else if (S.attC && S.attT === now && B.a) {
      // only the one the ball flies to pulls it onto his hand, and only when his hand is near where it is going (08.11.2026: with
      // several players at their contact at once, e.g. spiker and blockers, the ball jumped between them)
      const a = B.a, t = Math.min(1, (now - a.t0) / a.dur);
      for (let i = 0; i < 3; i++) B.p[i] = a.from[i] + (a.to[i] - a.from[i]) * t; B.p[2] += a.h * 4 * t * (1 - t);
      let best = null, bd = 1.6; for (const c of S.attC) { const d = Math.hypot(c.p[0] - a.to[0], c.p[1] - a.to[1], c.p[2] - a.to[2]); if (d < bd) { bd = d; best = c; } }
      if (best) for (let i = 0; i < 3; i++) B.p[i] += (best.p[i] - B.p[i]) * best.w * t;
      if (t >= 1) { const d = Math.max(0.05, a.dur / 1000); B.v = best ? null : [(a.to[0] - a.from[0]) / d, (a.to[1] - a.from[1]) / d, (a.to[2] - a.from[2]) / d - 4 * a.h / d]; B.a = null; if (best) B.p = best.p.slice(); }
    }
    else if (B.a) {
      const a = B.a, t = Math.min(1, (now - a.t0) / a.dur); for (let i = 0; i < 3; i++) B.p[i] = a.from[i] + (a.to[i] - a.from[i]) * t; B.p[2] += a.h * 4 * t * (1 - t);
      // at the end of a flight nobody holds it: it flies on with its speed and gravity until the next touch (08.11.2026: it stopped
      // dead in the air, e.g. at the net after a spike)
      if (t >= 1) { const d = Math.max(0.05, a.dur / 1000); B.v = [(a.to[0] - a.from[0]) / d, (a.to[1] - a.from[1]) / d, (a.to[2] - a.from[2]) / d - 4 * a.h / d]; B.a = null; }
    } else if (B.v && dt > 0) {
      const v = B.v; v[2] -= 9.8 * dt; for (let i = 0; i < 3; i++) B.p[i] += v[i] * dt;
      if (B.p[2] < BR) { B.p[2] = BR; v[2] = Math.abs(v[2]) * 0.45; v[0] *= 0.7; v[1] *= 0.7; if (Math.abs(v[2]) < 0.6) v[2] = 0; } // it bounces, then rolls
      if (Math.hypot(v[0], v[1], v[2]) < 0.05) B.v = null;
    }
    // it turns about the axis across its way, as fast as it moves (08.11.2026: before about a fixed slanted axis)
    { const q = B.lastP || B.p, vx = B.p[0] - q[0], vy = B.p[1] - q[1], vz = B.p[2] - q[2], sp = Math.hypot(vx, vy, vz);
      if (dt > 0 && sp > 1e-4) { if (Math.hypot(vx, vy) > 1e-3) B.head = Math.atan2(vy, vx); B.spin += Math.min(14 * dt, sp / BR * 0.35); }
      B.lastP = B.p.slice(); }
    ballN.p = B.p.slice(); ballN.p[2] = Math.max(ballN.p[2], BR); ballN.r = [0, B.spin, B.head || 0]; // on the floor it lies on it
    world(scene, m4()); world(ballN, m4());
    if (noDraw) return;
    // draw
    gl.viewport(0, 0, lastW, lastH);
    gl.clearColor(0.16, 0.12, 0.1, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.disable(gl.BLEND); gl.depthMask(true);
    gl.disable(gl.CULL_FACE); gl.frontFace(gl.CW);
    // floor (no depth: the mirror pictures lie below it), then the shiny floor of the game: the walls, players, referee and ball
    // mirrored under it, faintly (pictures from the game, 02.11.2026). Depth first, then colour, so each pixel only gets its nearest surface.
    const fw = HW.x1 - HW.x0, fl = HW.y1 - HW.y0, hr = H.ready;
    gl.depthMask(false);
    if (hr) drawHall(H.floor, VP, 1); else drawFlat(T.wood, [(HW.x0 + HW.x1) / 2, (HW.y0 + HW.y1) / 2, 0], [fw, fl, 1], 0, [1, 1, 1, 1], [fw / 4, fl / 4]);
    gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    if (hr) drawHall(H.low, VPR, 0.16, true, 1);
    else for (const q of WALLQ) if (q[1][2] < 3) drawFlat(q[0], q[1], q[3], q[2], [q[5][0], q[5][1], q[5][2], 0.16], q[4], VPR);
    reflList.length = 0; for (const F of figs) collect(F.root, reflList); collect(REF.root, reflList); collect(ballN, reflList);
    gl.depthMask(true); gl.colorMask(false, false, false, false);
    gl.useProgram(PT.p); gl.uniformMatrix4fv(PT.u.uVP, false, VPR); gl.uniform3fv(PT.u.uLight, LIGHT); gl.uniform3fv(PT.u.uEye, EYE); gl.uniform1f(PT.u.uAlpha, 0.3);
    for (const m of reflList) drawToon(m, false, time);
    gl.colorMask(true, true, true, true); gl.depthMask(false);
    for (const m of reflList) drawToon(m, false, time);
    gl.uniform1f(PT.u.uAlpha, 1); gl.depthMask(true); gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.colorMask(false, false, false, false);
    if (hr) drawHall(H.floor, VP, 1); else drawFlat(T.wood, [(HW.x0 + HW.x1) / 2, (HW.y0 + HW.y1) / 2, 0], [fw, fl, 1], 0);
    gl.colorMask(true, true, true, true);
    // walls with their pictures (the game's hall: everything solid)
    gl.disable(gl.BLEND);
    if (hr) drawHall(H.solid, VP, 1, false, 1); else for (const q of WALLQ) drawFlat(q[0], q[1], q[3], q[2], q[5], q[4]);
    // court lines, shadows, rings
    gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
    gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(-1, -1);
    if (hr) drawHall(H.flat, VP, 1); else drawFlat(T.court, [4.5, 9, 0.002], [11 * 512 / 440, 20 * 1024 / 800, 1], 0, [1, 1, 1, 1]);
    // shadows of the players and of the ball
    for (const F of figs) drawFlat(T.blob, [F.pos[0], F.pos[1], 0.004], [1.25, 1.25, 1], 0, [1, 1, 1, Math.max(0.25, 0.9 - Math.max(0, F.pose.z) * 0.5)]);
    const bh = Math.max(0, B.p[2]), bs = BR * 1.85 + bh * 0.06; drawFlat(T.blob, [B.p[0], B.p[1], 0.006], [bs, bs, 1], 0, [1, 1, 1, Math.max(0.15, 0.7 - bh * 0.08)]);
    // golden ring under a player who uses an Ultimate
    for (const F of figs) if (F.aura > 0) drawFlat(T.ring, [F.pos[0], F.pos[1], 0.008], [1.9, 1.9, 1], time * 2, [1, 1, 1, Math.min(1, F.aura)]);
    gl.disable(gl.POLYGON_OFFSET_FILL); gl.depthMask(true); gl.disable(gl.BLEND);
    // bodies, then their outlines (the back faces pushed out a little, in dark)
    drawList.length = 0; outList.length = 0;
    collect(scene, drawList, outList); collect(ballN, drawList, outList);
    for (const F of figs) { const a = Math.min(1, F.aura), e = a > 0 ? [0.13 * a, 0.09 * a, 0.02 * a] : [0, 0, 0]; setEmis(F.root, e); }
    gl.useProgram(PT.p); gl.uniformMatrix4fv(PT.u.uVP, false, VP); gl.uniform3fv(PT.u.uLight, LIGHT); gl.uniform3fv(PT.u.uEye, EYE);
    for (const m of drawList) drawToon(m, false, time);
    gl.enable(gl.CULL_FACE); gl.cullFace(gl.FRONT);
    for (const m of outList) drawOutline(m, time);
    gl.disable(gl.CULL_FACE);
    // see-through things: the gallery railing, the basketball boards, the net
    gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.depthMask(false);
    if (hr) drawHall(H.see, VP, 1, false, 1); else for (const q of SEEQ) drawFlat(q[0], q[1], q[3], q[2], q[5], q[4]);
    drawNet();
    // sparks of Ultimates
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
    for (let i = S.fx.length - 1; i >= 0; i--) { const f = S.fx[i], t = (now - f.t0) / f.dur; if (t >= 1) { S.fx.splice(i, 1); continue; } drawSpr(T.spark, [f.p[0], f.p[1], f.p[2] + t * f.up], f.s * (1 - t * 0.5), f.s * (1 - t * 0.5), [0, 0], [1, 1, 1, 1 - t]); }
    gl.depthMask(true); gl.disable(gl.BLEND);
  }
  function setEmis(nd, e) { for (const m of nd.meshes) m.emis = e; for (const k of nd.kids) setEmis(k, e); }
  // a rigged model: its bones and weights, and the bone matrices of its pose
  function bindSkin(m) {
    const k = m.skin, g = m.g;
    gl.uniform1f(PT.u.uSkin, k ? 1 : 0);
    bindAttr(PT, 'aJ', k ? g.j : null, 4); bindAttr(PT, 'aW', k ? g.w : null, 4);
    if (k) gl.uniform4fv(PT.u.uB, k.M);
  }
  function drawOutline(m, time) {
    const u = PT.u, g = m.g, s = m.n.s, k = Math.max(0.03, Math.min(Math.abs(s[0]), Math.abs(s[1]), Math.abs(s[2])));
    gl.uniformMatrix4fv(u.uM, false, m.n.w); gl.uniform1f(u.uOut, 0.011 / k);
    bindAttr(PT, 'aPos', g.pos, 3); bindAttr(PT, 'aNrm', g.nrm, 3); bindAttr(PT, 'aUv', g.uv, 2); bindAttr(PT, 'aCol', null, 3); bindAttr(PT, 'aPh', null, 1);
    bindSkin(m);
    gl.uniform1f(u.uIsOut, 1); gl.uniform1f(u.uBob, 0); gl.uniform1f(u.uTwo, 0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, g.ib); gl.drawElements(gl.TRIANGLES, g.n, gl.UNSIGNED_SHORT, 0);
    gl.uniform1f(u.uOut, 0);
  }
  function drawNet() {
    // vertical net between the posts: a plane turned up, 1 m high below the band
    const nd = {p: [4.5, 9, 1.94], r: [Math.PI / 2, 0, 0], s: [10.3, 0.98, 1]}; trs(nd, flatM);
    gl.useProgram(PF.p); gl.uniformMatrix4fv(PF.u.uVP, false, VP); gl.uniformMatrix4fv(PF.u.uM, false, flatM);
    gl.uniform2fv(PF.u.uUvS, [10.3 / 0.8 * 0.25, 1]); gl.uniform4fv(PF.u.uTint, [1, 1, 1, 0.9]);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, T.net); gl.uniform1i(PF.u.uTex, 0);
    bindAttr(PF, 'aPos', GEO.plane.pos, 3); bindAttr(PF, 'aUv', GEO.plane.uv, 2);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, GEO.plane.ib); gl.drawElements(gl.TRIANGLES, GEO.plane.n, gl.UNSIGNED_SHORT, 0);
  }
  // ---------------------------------------------------------------- animation step of one player
  const tmpPose = Object.assign({}, READY);
  const BLEND_MS = 260; // a model that switches between two motions blends over this time instead of jumping
  // the game's ready clip (currency_ready_1) has a step in its middle (frames 5 to 13, one knee bent up to 131 degrees, the foot
  // behind the body); looped, every player kicked a leg back about once a second. Only its calm part is used now, swaying slowly
  // forth and back like the players in the CC videos (08.11.2026): frames 15 to 27 and on through 0 to 3 (27 is frame 0 again)
  function idleF(a, t) {
    if (a.n < 20) return (t * a.fps) % (a.n - 1);
    const lo = Math.round(a.n * 0.54), span = a.n - 1 - lo + Math.round(a.n * 0.11), u = (1 - Math.cos(t * Math.PI * 2 / 1.8)) / 2;
    let f = lo + u * span; if (f > a.n - 1) f -= a.n - 1; return f;
  }
  // walking and running with the game's own clips (12.11.2026): the body goes only as far as the standing foot pushes it, so the
  // feet stay on the floor (gait). Long or quick ways: the run, turned the way he runs; short ones: the walk, forward or, when that
  // keeps him facing the net better, backward. He goes slower while he still turns, so he never slides sideways, and he is turned
  // so that the clip's own way points where he goes (Run_Left drifts 9 degrees to the right, Walk_Left 13 to the left).
  const RUN_V = 5.6, WALK_V = 2.2, RUN_FAST = 6;
  const angd = (a, b) => ((a - b) % (Math.PI * 2) + Math.PI * 3) % (Math.PI * 2) - Math.PI;
  const relo = F => { if (F.loco) { delete F.loco.run; delete F.loco.back; } }; // a new way: run or walk is chosen again
  function loco(F, T, v, dt, sk, quick) {
    const dx = T[0] - F.pos[0], dy = T[1] - F.pos[1], dist = Math.hypot(dx, dy);
    if (dist < 0.02) { F.loco = null; return null; }
    const L = F.loco = F.loco || {ph: null, t: 0};
    L.t += dt;
    if (L.run == null) L.run = dist > 1.4 || v > 2.9;
    const a = animClips(L.run ? 'run' : 'walk')[0]; if (!a) return null;
    const G = gait(sk.rig, a), k = (F.root.s && F.root.s[0]) || 1, way = G.way * k; if (!(way > 0.1)) return null;
    // he starts at the moment of the cycle in which the foot he stands on is where it stands now, so it does not slide into place
    // while the motion blends in
    if (L.ph == null) {
      L.ph = 0;
      if (sk.last) {
        const M = sk.last, bp = sk.rig.bp, pf = b => { const o = b * 12, X = bp[b * 3], Y = bp[b * 3 + 1], Z = bp[b * 3 + 2]; return [M[o] * X + M[o + 1] * Y + M[o + 2] * Z + M[o + 3], M[o + 4] * X + M[o + 5] * Y + M[o + 6] * Z + M[o + 7], M[o + 8] * X + M[o + 9] * Y + M[o + 10] * Z + M[o + 11]]; };
        const P = [pf(16), pf(20)], sd = P[0][2] <= P[1][2] ? 0 : 1; let best = Infinity;
        for (let f = 0; f < G.cyc; f++) { const q = G.ft[f][sd]; if (q[2] >= G.z0 + G.thr) continue; const d = Math.hypot(q[0] - P[sd][0], q[1] - P[sd][1]); if (d < best) { best = d; L.ph = f / G.cyc; } }
      }
    }
    const dir = Math.atan2(-dx, dy), phi = Math.atan2(-G.wv[0], G.wv[1]);
    if (L.back == null) L.back = !L.run && Math.abs(angd(dir + Math.PI, F.yaw0)) < Math.abs(angd(dir, F.yaw0)) - 0.2;
    // he turns once to where he goes and keeps that turn; only when the way bends by more than 30 degrees while he goes straight
    // does he turn again (turning on the standing foot moves the body a little, so turning after every small change of the way made
    // him circle round his spot); on the last bit he goes straight onto it
    const want = L.back ? dir - phi + Math.PI : dir - phi, near = dist < 0.6 && L.face != null;
    if (L.face == null || (!near && Math.abs(angd(want, L.face)) > 0.5 && Math.cos(angd(F.yaw, L.face)) > 0.97)) L.face = want;
    const face = L.face; F.faceTo = face;
    // he goes only when turned that way (until then he turns on the spot, on the foot that stands), starts once the motion has
    // blended in (BLEND_MS), speeds up and slows down on the last bit, so the feet do not slide then either. The cycle goes on at the pace he
    // should have, and the body goes where the standing foot pushes it in that part of the cycle (in his own turn, so the foot
    // stays where it stands); the last bit straight onto his spot.
    const al = Math.max(0, (Math.cos(angd(F.yaw, face)) - 0.75) / 0.25);
    // (quick: to the block, to the receive of a serve, to his spot for the set or the attack; he goes at once and faster)
    const dp = dt * Math.max(L.run ? (quick ? RUN_FAST : RUN_V) : WALK_V, v || 0) * al * smooth(Math.max(0, Math.min(1, (L.t - (quick ? 0 : BLEND_MS / 1000)) / 0.25))) * Math.min(1, 0.3 + dist / 0.6) / way;
    const ph = L.ph + (L.back ? -dp : dp), q0 = gaitCw(G, L.ph * G.cyc), q1 = gaitCw(G, (ph - Math.floor(ph)) * G.cyc), w = Math.floor(ph);
    const gx = (q1[0] - q0[0] + w * G.wv[0]) * k, gy = (q1[1] - q0[1] + w * G.wv[1]) * k, c = Math.cos(F.yaw), s_ = Math.sin(F.yaw);
    let mx = gx * c - gy * s_, my = gx * s_ + gy * c; const ml = Math.hypot(mx, my);
    if (near) { mx = dx / dist * ml; my = dy / dist * ml; }
    L.ph = ph - w;
    const g = {a, f: L.ph * G.cyc, key: L.run ? 'run' : 'walk'};
    if (ml >= dist) { F.pos[0] = T[0]; F.pos[1] = T[1]; F.loco = null; } else { F.pos[0] += mx; F.pos[1] += my; }
    return g;
  }
  // a clip that carries the body (rmPlan, 12.11.2026): at its contact the body is at rm.to (a clip without a ball: at its first
  // frame where he stood), the way of its own steps around that; a body that was elsewhere when the clip took over comes there by
  // the contact (only when there was no time to go there first)
  function rmAt(rm, f) {
    const p = gaitAt(rm.G, f), ox = (p[0] - rm.cc[0]) * rm.k, oy = (p[1] - rm.cc[1]) * rm.k;
    return [rm.to[0] + ox * rm.cs - oy * rm.sn, rm.to[1] + ox * rm.sn + oy * rm.cs];
  }
  function rmPos(F, rm, f) {
    if (!rm.b) { const q = rmAt(rm, f); rm.b = {f, e: [F.pos[0] - q[0], F.pos[1] - q[1]]}; }
    // (20.11.2026: evenly and over at least 6 frames; with a smooth blend over the few frames before a block's contact the blocker was
    // pushed up to 0.6 m in one frame; what is left at the contact the ball's pull onto the hands covers)
    const P = rmAt(rm, f), w = rm.c == null ? 1 : 1 - Math.max(0, Math.min(1, (f - rm.b.f) / Math.max(6, rm.c - rm.b.f)));
    const x = P[0] + rm.b.e[0] * w, y = P[1] + rm.b.e[1] * w;
    return [Math.max(-1.5, Math.min(10.5, x)), F.opp ? Math.min(8.75, y) : Math.max(9.25, y)];
  }
  function step(F, now, dt, time) {
    let pose, g = null, pre = null;
    const sk = F.glb && F.glb.game && F.glb.skin; // a model from the game: it plays the game's clips
    if (F.yaw0 == null) F.yaw0 = F.yaw;
    if (F.clip) {
      const c = F.clip, t = (now - c.t0) / c.dur;
      // a game clip may run on after the page's own clip: the player then stays where the action brought him
      if (t >= 1 && !(sk && c.g && now - c.t0 < c.g.end)) { F.clip = null; F.from = F.pos.slice(); F.loco = null; }
      else {
        pose = sample(c.clip, Math.max(0, Math.min(1, t)), tmpPose);
        const rm = sk && c.g && c.g.rm;
        if (rm) {
          // 12.11.2026: before the clip starts he runs or walks to where it begins (pre, below), then its own steps carry him
          const ts = (now - c.t0) / 1000 - c.g.shift;
          if (ts < 0 && rm.pre && !rm.b) pre = rm;
          else { const f = Math.max(0, Math.min(c.g.a.n - 1, ts * c.g.a.fps * (c.g.rate || 1))); F.pos = rmPos(F, rm, f); g = {a: c.g.a, f, key: c.t0}; }
        } else {
          const go = sk && c.g && c.g.arrT ? smooth(Math.max(0, Math.min(1, (now - c.t0) / 1000 / c.g.arrT))) : pose.go;
          F.pos = [c.from[0] + (c.to[0] - c.from[0]) * go, c.from[1] + (c.to[1] - c.from[1]) * go];
          if (sk && c.g) g = {a: c.g.a, f: Math.max(0, Math.min(c.g.a.n - 1, ((now - c.t0) / 1000 - c.g.shift) * c.g.a.fps * (c.g.rate || 1))), key: c.t0};
        }
      }
    }
    const p0 = F.pos.slice();
    if (!F.clip || pre) {
      // back to his spot (or, before a clip, to where it begins)
      const HM = pre ? pre.mid : F.blockHome || F.home, dx = HM[0] - F.pos[0], dy = HM[1] - F.pos[1], dist = Math.hypot(dx, dy);
      pose = Object.assign(tmpPose, READY); pose.sL = READY.sL.slice(); pose.sR = READY.sR.slice();
      if (sk && o.anim !== false && animClips('run').length && animClips('walk').length) {
        // a model from the game walks and runs with the game's clips (loco); standing, it keeps the game's ready stance, each one a
        // little out of step with the others, a server the serve's ready clip
        F.runD = null;
        // a few centimetres off his spot (after turning on one foot) he stays; before a clip he goes the last bit too
        g = F.loco || dist > (pre ? 0.12 : 0.25) ? loco(F, HM, pre ? pre.v : 0, dt, sk, !pre && !!F.blockHome) : null;
        if (!g && dist > 0.02 && (F.loco || dist > (pre ? 0.12 : 0.25))) { const sp = Math.min(dist, dt * 2.6); F.pos[0] += dx / dist * sp; F.pos[1] += dy / dist * sp; } // a run without steps (no such clip so far)
        if (!g && pre) g = {a: F.clip.g.a, f: 0, key: F.clip.t0}; // there before his clip starts: he waits in its first frame, so it starts without a blend
        if (!g) {
          const idle = animClips('idle')[0], sr = F.server && !pre && animClips('serveready')[0];
          if (sr) g = {a: sr, f: ((time * sr.fps) % (sr.n - 1)), key: 'sready'};
          else if (idle) g = {a: idle, f: idleF(idle, time + F.home[0] * 0.37), key: 'idle'};
        }
      } else if (dist > 0.04) {
        // a built figure: like the CC videos (08.11.2026), short ways are a shuffle in the ready stance, long ways a light run
        if (F.runD == null || F.runD < dist) F.runD = dist;
        const run = F.runD > 1.4, sp = Math.min(dist, dt * (run ? 4.2 : 2.6)); F.pos[0] += dx / dist * sp; F.pos[1] += dy / dist * sp;
        // to the block: side steps along the net, facing it (08.11.2026, like the CC videos)
        if (F.blockHome) { const k = Math.min(dist, dt * 3.4) - sp; F.pos[0] += dx / dist * k; F.pos[1] += dy / dist * k; }
        if (run && !F.blockHome) F.faceTo = Math.atan2(-dx, dy);
        F.walk += dt * (run ? 10 : 13);
        const a = Math.sin(F.walk);
        if (run && !F.blockHome) {
          pose.hL = 14 + 26 * a; pose.hR = 14 - 26 * a; pose.kL = 14 + 30 * Math.max(0, -a) + 8 * Math.max(0, a); pose.kR = 14 + 30 * Math.max(0, a) + 8 * Math.max(0, -a);
          pose.sL = [26 - 26 * a, 12]; pose.sR = [26 + 26 * a, 12]; pose.eL = 80; pose.eR = 80; pose.lean = 10;
        } else {
          const b = Math.abs(a);
          pose.hL = 26 + 6 * a; pose.hR = 26 - 6 * a; pose.kL = 40 + 6 * b; pose.kR = 40 + 6 * b;
        }
      } else {
        F.runD = null;
        const b = Math.sin(time * 3.1 + F.home[0]) * 3;
        pose.kL = 42 + b; pose.kR = 42 + b; pose.hL = 24 + b * 0.6; pose.hR = 24 + b * 0.6;
      }
    }
    // turn towards the way he goes, and back to the net when he stands or plays the ball (08.11.2026)
    { const hold = F.clip && !pre, want = hold ? F.yaw0 : F.faceTo != null ? F.faceTo : F.yaw0, dY = ((want - F.yaw) % (Math.PI * 2) + Math.PI * 3) % (Math.PI * 2) - Math.PI;
      // 12.11.2026: a model from the game that turns on the spot turns on the foot that stands (as drawn in the last frame), not about
      // his middle, so that foot does not slide round; not while he walks or runs (his steps carry him) or plays a clip
      let piv = null;
      if (sk && !hold && sk.last && Math.hypot(F.pos[0] - p0[0], F.pos[1] - p0[1]) < 0.002) { const pf = b => { const o = b * 12, M = sk.last, bp = sk.rig.bp, X = bp[b * 3], Y = bp[b * 3 + 1], Z = bp[b * 3 + 2]; return [M[o] * X + M[o + 1] * Y + M[o + 2] * Z + M[o + 3], M[o + 4] * X + M[o + 5] * Y + M[o + 6] * Z + M[o + 7], M[o + 8] * X + M[o + 9] * Y + M[o + 10] * Z + M[o + 11]]; }; const l = pf(16), r = pf(20), q = l[2] < r[2] ? l : r; if (q[2] < sk.rig.foot + 0.06) piv = q; }
      // 20.11.2026 (the user: "die Charaktere glitchen oft rum"): at most 7 rad/s (10 in a clip); before, a turn on the spot took up to
      // 59 degrees in one frame and, turned on the standing foot, moved the body up to 0.5 m at once (the game: 100-240 deg/s, moveparam)
      const y0 = F.yaw, mx = dt * (hold ? 10 : 7); F.yaw += Math.max(-mx, Math.min(mx, dY * Math.min(1, dt * (hold ? 16 : 10)))); F.faceTo = null;
      if (piv && F.yaw !== y0) { const k = (F.root.s && F.root.s[0]) || 1, c0 = Math.cos(y0), s0 = Math.sin(y0), c1 = Math.cos(F.yaw), s1 = Math.sin(F.yaw); F.pos[0] += (piv[0] * (c0 - c1) - piv[1] * (s0 - s1)) * k; F.pos[1] += (piv[0] * (s0 - s1) + piv[1] * (c0 - c1)) * k; } }
    if (g) pose.z = animZ(g.a, g.f) + (g.key === 'idle' && F.runD != null ? Math.abs(Math.sin(F.walk)) * 0.025 : 0); // the game's clips stay in place: the jump lifts the whole model
    F.pose = {z: pose.z};
    F.dbg = g ? {k: g.a.kind, f: g.f, c: g.a.c, key: ['idle', 'run', 'walk', 'sready'].indexOf(g.key) >= 0 ? g.key : 'clip'} : null; // ctl.probe (tests)
    F.aura = Math.max(0, F.aura - dt * 1.1);
    applyPose(F, pose, time);
    if (sk) {
      if (g) animPose(sk.rig, g.a, g.f, sk.M);
      // blend when the motion changes (page pose <-> game clip, one clip to the next)
      const src = g ? g.key : 'page';
      if (!sk.last) sk.last = Float32Array.from(sk.M);
      if (sk.src !== src) { if (sk.src !== undefined) { sk.from = Float32Array.from(sk.last); sk.bt = now; } sk.src = src; }
      if (sk.from && now - sk.bt < BLEND_MS) { const k = smooth((now - sk.bt) / BLEND_MS), M = sk.M, A0 = sk.from; for (let i = 0; i < M.length; i++) M[i] = A0[i] + (M[i] - A0[i]) * k; }
      sk.last.set(sk.M);
      // the ball meets the hand: over the last 6 frames before a clip's contact the ball is pulled onto the clip's own ball, so the
      // hand hits it instead of passing through it (08.11.2026)
      if (g && g.a.b && g.a.c != null && F.clip && F.clip.g && g.a === F.clip.g.a && !/^serve/.test(g.a.kind)) {
        const dl = g.a.c - g.f;
        if (dl >= -0.5 && dl <= 6) {
          const p = animBall(sk.rig, g.a, g.a.c); // where his hands will meet it, not where the ball is in his hands now
          if (p) { const c = Math.cos(F.yaw), s_ = Math.sin(F.yaw), k = (F.root.s && F.root.s[0]) || 1; (S.attC = S.attT === now ? S.attC : []).push({p: [F.pos[0] + (p[0] * c - p[1] * s_) * k, F.pos[1] + (p[0] * s_ + p[1] * c) * k, Math.max(0, animZ(g.a, g.a.c)) + p[2] * k], w: smooth(Math.max(0, Math.min(1, 1 - dl / 6)))}); S.attT = now; }
        }
      }
      // the server holds and tosses the ball like in the game: until the serve's contact the ball follows the clip's ball
      if (g && g.a.b && (g.key === 'sready' || (/^serve/.test(g.a.kind) && g.a.kind !== 'serveready' && g.a.c != null && g.f <= g.a.c - 1))) { // (in the clip's contact frame its ball has already left the hand)
        const p = animBall(sk.rig, g.a, g.f);
        if (p) { const c = Math.cos(F.yaw), s_ = Math.sin(F.yaw), k = (F.root.s && F.root.s[0]) || 1; S.hold = [F.pos[0] + (p[0] * c - p[1] * s_) * k, F.pos[1] + (p[0] * s_ + p[1] * c) * k, Math.max(-0.5, pose.z || 0) + p[2] * k]; S.holdT = now; } // the figure is FIG times larger than its model
      }
    }
  }
  // which of the game's motions: Quick or Power spike, the Ultimate's big spike, the player's serve (08.11.2026)
  function animKind(kind, x) {
    x = x || {};
    if (kind === 'spike') { if (x.ult && animClips('spikemax').length) return 'spikemax'; if (x.sub === 'quick' && animClips('spikeq').length) return 'spikeq'; return 'spike'; }
    if (kind === 'serve') { const k = {jump: 'serve_jump', jfloat: 'serve_jfloat', over: 'serve_jfloat', under: 'serve_under'}[x.svk] || 'serve_jump'; return animClips(k).length ? k : 'serve'; }
    return kind;
  }
  // which of the kind's clips (12.11.2026): the one whose own steps best cover his way to the ball, so that he has the least to go
  // before it starts (a few that fit about as well, at random); with where the body is at its contact and where the ball meets his
  // hands. A clip without a ball (cheer) starts where he stands, and one that does not take him into the net is preferred.
  function rmPlan(F, ak, to, x) {
    const L = animClips(ak); if (!L.length) return null;
    const rig = F.glb.skin.rig, k = (F.root.s && F.root.s[0]) || 1, yw = F.yaw0 != null ? F.yaw0 : (F.opp ? 0 : Math.PI);
    const base = {k, cs: Math.cos(yw), sn: Math.sin(yw)}, rot = p => [(p[0] * base.cs - p[1] * base.sn) * k, (p[0] * base.sn + p[1] * base.cs) * k];
    const C = [];
    for (const a of L) {
      const G = gait(rig, a);
      if (a.c != null && (to || (x && x.to))) {
        // the body at the contact: placed so that his forearms (a receive), hands (a set, a block) or hitting hand (a spike) are where
        // the ball comes (08.11.2026), or on the page's spot when there is no ball
        let tx = to ? to[0] : x.to[0], ty = to ? to[1] : x.to[1], hit = null;
        const p = a.b && x && x.to ? animBall(rig, a, a.c) : null;
        if (p) {
          const h = rot(p); tx = Math.max(-0.8, Math.min(9.8, x.to[0] - h[0])); ty = F.opp ? Math.min(8.7, x.to[1] - h[1]) : Math.max(9.3, x.to[1] - h[1]);
          hit = [tx + h[0], ty + h[1], Math.max(0, animZ(a, a.c)) + p[2] * k];
        }
        const rm = Object.assign({G, a, c: a.c, to: [tx, ty], cc: gaitAt(G, a.c)}, base), s0 = rmAt(rm, 0);
        C.push({a, rm, hit, d: Math.hypot(s0[0] - F.pos[0], s0[1] - F.pos[1])});
      } else if (a.c == null && !to) {
        const rm = Object.assign({G, a, c: null, to: F.pos.slice(), cc: [0, 0]}, base);
        let ahead = 0; for (let f = 0; f < a.n; f++) ahead = Math.max(ahead, gaitAt(G, f)[1] * k);
        C.push({a, rm, hit: null, d: Math.max(0, ahead - (Math.abs(F.pos[1] - 9) - 0.5)) * 10 + Math.random()});
      }
    }
    if (!C.length) return null;
    const best = Math.min(...C.map(c => c.d)), ok = C.filter(c => c.d <= best + 0.3), c = ok[Math.floor(Math.random() * ok.length)];
    return {a: c.a, rm: c.rm, hit: c.hit, dA: c.d};
  }
  function play(F, kind, to, ms, x) {
    if (kind === 'serve') { F.server = false; cine(F, (ms || 1400) + 700, 7, 1.7); }
    else if (x && x.ult && kind === 'spike' && !F.opp) cine(F, (ms || 900) + 700, 8, 2.2); // only our Ultimate spikes, at most every 6 s
    // the game's clip of this action; a model from the game takes the one whose own steps fit his way best (rmPlan, 12.11.2026)
    const sk = F.glb && F.glb.game && F.glb.skin, ak = animKind(kind, x);
    const R = o.anim !== false && sk && kind !== 'serve' ? rmPlan(F, ak, to, x) : null, a = R ? R.a : o.anim !== false && animClip(ak);
    relo(F);
    // the new ball flow (x.plan, 11.11.2026): ms is the ball's flight to this contact; a player who has further to go than he can
    // run in that time gets the time he needs (at most 0.7 s more), and the page is told (ctl.lastMs) so the ball takes as long.
    // 12.11.2026: for a model from the game that is the run to where his clip starts and the clip up to its contact (not for a
    // block, which keeps the time of the other side's attack)
    if (x && x.plan && to) {
      let need = Math.hypot(to[0] - F.pos[0], to[1] - F.pos[1]) / 5.5;
      // + turning, blending in, speeding up, slowing down; 19.11.2026: only the blend when he already stands where his clip begins (the
      // game's flights are short: jump serve 0.6 s, set 1.13 s; before, every receive and attack took at least 0.65 s more than its clip)
      if (R && R.rm.c != null && kind !== 'block') need = Math.max(need, R.dA / RUN_FAST + R.a.c / R.a.fps / 1.35 + BLEND_MS / 1000 + 0.39 * Math.min(1, R.dA / 1.5));
      ms = Math.max(ms, Math.min(ms + 700, need * 1000));
    }
    S.lastMs = ms;
    const clip = CLIPS[kind] || CLIPS.receive;
    // (20.11.2026: up to 3.6 s, not 2.6 s: with the game's flights, e.g. 1.67 s to the setter at c 0.5, the page clip ended its contact
    // early and the game clip's contact came before the ball, which then jumped off the hands back onto its way)
    const dur = clip.c ? Math.max(260, Math.min(3600, ms / clip.c)) : Math.max(500, ms || 1200);
    F.clip = {kind, clip, t0: S.vnow || performance.now(), dur, from: F.pos.slice(), to: to || F.pos.slice()};
    // the game's clip of this action, at its own speed: shift (s) moves it so that its contact frame comes when the page plays the
    // ball (clip.c of dur); it starts held on its first frame or a little into the clip, and may outlast the page's clip (end)
    // 08.11.2026 (the user: "nicht so flüssig wie in den Videos"): when the ball comes sooner than the clip reaches its contact, the
    // clip plays up to 1.35x faster from its first frame instead of starting in its middle
    if (a) {
      const T = (a.n - 1) / a.fps, tc = a.c == null || !clip.c ? null : (ms > 0 ? ms : clip.c * dur) / 1000; // the contact when the ball comes
      let rate = 1, shift = 0;
      if (tc != null) { const need = a.c / a.fps; rate = Math.min(1.35, Math.max(1, need / Math.max(0.05, tc))); shift = tc - need / rate; }
      const lead = {spike: 8, spikeq: 8, spikemax: 8, block: 3, dump: 7, set: 4, receive: 2, save: 2}[ak];
      const arr = a.c != null && lead != null ? Math.max(0, a.c - lead) / a.fps / rate : 0;
      F.clip.g = {a, shift, rate, arrT: lead != null ? Math.max(0.08, shift + arr) : 0, end: Math.max(dur, (T / rate + shift) * 1000)};
      // 12.11.2026 (the user: "manchmal sliden die setter einfach zum ball", "alle sliden bisschen"): a model from the game goes
      // first, with the run or the walk, to where the clip begins (pre, while the clip waits for its time), and from there the
      // clip's own steps carry him to the ball. Before, he was pushed there while the clip stood on its first frame or stepped on
      // the spot. He goes there as fast as he must (at least his normal pace) and waits in the ready stance if he is early.
      if (R) {
        const rm = R.rm, fS = shift >= 0 ? 0 : Math.min(a.n - 1, -shift * a.fps * rate), mid = rmAt(rm, fS), dA = Math.hypot(mid[0] - F.pos[0], mid[1] - F.pos[1]), tA = Math.max(0, shift) - 0.6;
        rm.mid = mid; rm.pre = shift > 0.06 && dA > 0.05; rm.v = Math.min(8.5, tA > 0.05 ? dA / tA : 8.5); rm.b = null;
        F.clip.g.rm = rm; F.clip.to = rm.to.slice();
        return R.hit;
      }
      // stand where the clip's own ball at its contact meets the ball (08.11.2026): the player is placed so that his forearms (a
      // receive), hands (a set, a block) or hitting hand (a spike) are where the ball comes, and the page is told that point, so the
      // ball flies exactly there (before he stood 0.35 behind every ball, and the ball came at a fixed height)
      if (a.b && a.c != null && x && x.to && F.glb && F.glb.skin) {
        const p = animBall(F.glb.skin.rig, a, a.c);
        if (p) {
          const k = (F.root.s && F.root.s[0]) || 1, yw = F.yaw0 != null ? F.yaw0 : (F.opp ? 0 : Math.PI), c = Math.cos(yw), s_ = Math.sin(yw);
          const ox = (p[0] * c - p[1] * s_) * k, oy = (p[0] * s_ + p[1] * c) * k;
          // a serve is hit where the server stands: the page learns where his hand meets the ball, so the next flight starts there
          if (kind === 'serve') { const q = animBall(F.glb.skin.rig, a, a.c - 1) || p; return [F.pos[0] + (q[0] * c - q[1] * s_) * k, F.pos[1] + (q[0] * s_ + q[1] * c) * k, Math.max(0, animZ(a, a.c - 1)) + q[2] * k]; }
          const tx = Math.max(-0.8, Math.min(9.8, x.to[0] - ox)), ty = F.opp ? Math.min(8.7, x.to[1] - oy) : Math.max(9.3, x.to[1] - oy);
          F.clip.to = [tx, ty];
          return [tx + ox, ty + oy, Math.max(0, animZ(a, a.c)) + p[2] * k];
        }
      }
    }
    return null;
  }
  // where a player stands to play a ball at (x, y): a little behind it, seen from his side
  const standAt = (F, w, kind) => {
    const back = kind === 'block' ? 0.35 : kind === 'spike' || kind === 'dump' ? 0.5 : kind === 'serve' ? 0 : 0.35;
    const dir = F.opp ? -1 : 1;
    let y = w[1] + back * dir; if (!F.opp) y = Math.max(9.35, y); else y = Math.min(8.65, y);
    if (kind === 'serve') return F.home.slice();
    return [Math.max(-0.5, Math.min(9.5, w[0])), y];
  };

  // the block like the game (08.11.2026): when the other side sets, the three at the front step along the net to the attack and
  // stand side by side; they jump together and go back to their spots afterwards
  function blockForm(list, x, y) {
    const front = list.filter(F => [2, 3, 4].indexOf(+F.slot) >= 0).sort((a, b) => a.home[0] - b.home[0]);
    if (!front.length) return;
    const cx = Math.max(1.3, Math.min(7.7, x)), gap = 0.8, x0 = cx - gap * (front.length - 1) / 2;
    front.forEach((F, i) => { F.blockHome = [Math.max(0.4, Math.min(8.6, x0 + gap * i)), y]; F.runD = null; relo(F); });
  }
  const unform = list => { for (const F of list) { if (F.blockHome) relo(F); F.blockHome = null; } };
  // 19.11.2026, from the server frames: while the pass goes to the setter, the front row's attackers step back from the net to where
  // their run-up starts (5.7 m from it, median of 223 attacks: the spike's motion runs 3.5 m and hits 2.4 m from the net), so the set
  // is not held up by an attacker who first has to go back; ours who attacks next goes to where his clip begins (prep)
  const backOff = (list, setter) => { for (const f of list) if (f !== setter && [2, 3, 4].indexOf(+f.slot) >= 0) { f.blockHome = [f.home[0], f.opp ? 9 - 5.7 : 9 + 5.7]; f.runD = null; relo(f); } };
  // where a player waits for the serve (19.11.2026, from the server frames: the spots at the serve's contact in 25 JP matches): the
  // serving side's front row at the net (0.6 m, ready to block) and its back row 5.9 m from it, the receiving side's front row 2.5 m
  // and its back row 6.2 m from the net. Before, both sides stood like the receiving side of the page (2.2 and 6.6 m).
  const homeAt = (c, opp, serving) => { const front = Math.abs(c[1] - 9) < 4, d = serving ? (front ? 0.65 : 5.9) : (front ? 2.5 : 6.2); return [c[0], opp ? 9 - d : 9 + d]; };
  const ctl = {
    // our players on the court: lineup {slot: id}; serving 'us' or 'opp'
    lineup(slots, serving) {
      const want = new Set();
      if (serving) S.serving = serving; const sv0 = serving || S.serving; // (after the serve the page calls this without serving: the server goes to his spot)
      for (const [slot, id] of Object.entries(slots)) {
        want.add(String(id));
        let F = S.figs[id];
        const p = o.P(id); if (!p) continue;
        if (!F) {
          F = buildFigure(specOf(p.ch || p), false); F.id = id; F.yaw = Math.PI; add(scene, F.root); S.figs[id] = F; dress(F, p.ch || p); attachGLB(F, (p.ch || p).id);
          const c = o.OUR[slot] || [4.5, 14]; F.pos = c.slice(); F.from = c.slice();
        }
        F.slot = +slot; F.blockHome = null;
        const sv = +slot === 1 && serving === 'us'; F.server = sv;
        F.home = sv ? o.SERVE_US.slice() : homeAt(o.OUR[slot] || [4.5, 14], false, sv0 === 'us');
      }
      for (const id of Object.keys(S.figs)) if (!want.has(id)) { const F = S.figs[id]; F.alive = false; scene.kids = scene.kids.filter(k => k !== F.root); delete S.figs[id]; }
      for (const F of S.opp) { F.server = F.slot === 1 && serving === 'opp'; F.home = F.server ? o.SERVE_OPP.slice() : homeAt(o.OPP[F.slot], true, sv0 === 'opp'); }
    },
    act(id, kind, a) {
      S.oppLast = null;
      const F = S.figs[id]; if (!F) return;
      // the block: everyone standing ready at the net jumps with the leader at the same moment (08.11.2026, like the game); the
      // page's later calls for the ones who jump along are then left out
      if (kind === 'block') {
        const vt = S.vnow || performance.now();
        if (F.blockT && vt - F.blockT < 1500) return F.blockHit || undefined; // he already jumps: where his hands will be
        const ms = (a && a.ms) || 400;
        for (const f of Object.values(S.figs)) if (f !== F && f.blockHome) { const z = a && a.to ? a.to[2] : 2.9; f.blockHit = play(f, 'block', standAt(f, [f.blockHome[0], 9.35], 'block'), ms, {to: [f.blockHome[0], 9.35, z]}); f.blockT = vt; f.blockHome = null; }
        F.blockT = vt;
      }
      if (kind === 'block' && F.blockHome) { a = Object.assign({}, a, {to: [F.blockHome[0], 9.35, a && a.to ? a.to[2] : 2.9]}); F.blockHome = null; }
      else if (kind !== 'block') unform(Object.values(S.figs));
      if (kind === 'set') backOff(Object.values(S.figs), F);
      if (kind === 'set') blockForm(S.opp, 4.5, 8.4); else if (kind === 'spike' && a && a.to) blockForm(S.opp, a.to[0], 8.4); else if (kind !== 'block') unform(S.opp);
      { const hit = play(F, kind, a && a.to ? standAt(F, a.to, kind) : null, (a && a.ms) || 400, a); if (kind === 'block') F.blockHit = hit; camAct(F, kind, a); return hit; }
      if (a && a.ult) { F.aura = 1.1; for (let i = 0; i < 14; i++) S.fx.push({t0: (S.vnow || performance.now()) + i * 40, dur: 900 + Math.random() * 500, p: [F.pos[0] + (Math.random() - 0.5) * 0.9, F.pos[1] + (Math.random() - 0.5) * 0.9, 0.2 + Math.random() * 1.2], up: 0.8 + Math.random() * 0.8, s: 0.12 + Math.random() * 0.1}); }
    },
    // the opponent's touch: the nearest opponent plays it
    opp(kind, a) {
      const w = a && a.to; if (!w) return;
      // nobody plays the ball twice in a row (test, 02.11.2026): the setter does not attack his own set, the receiver does not set
      let F = null; const prev = kind === 'serve' ? null : S.oppLast;
      if (kind === 'serve') F = S.opp.find(f => f.slot === 1);
      else if (kind === 'set') F = S.opp.find(f => f.slot === 3 && f !== prev) || S.opp.find(f => f.slot === 2 && f !== prev);
      else { let best = 1e9; for (const f of S.opp) { if (f === prev) continue; const d = Math.hypot(f.pos[0] - w[0], f.pos[1] - w[1]) + (kind === 'spike' && [2, 3, 4].indexOf(f.slot) < 0 ? 4 : 0); if (d < best) { best = d; F = f; } } }
      if (kind === 'block' && F && !F.blockHome) { const B = S.opp.filter(f => f.blockHome && f !== prev); if (B.length) { let best = 1e9; for (const f of B) { const d = Math.abs(f.blockHome[0] - w[0]); if (d < best) { best = d; F = f; } } } }
      S.oppLast = F;
      if (kind === 'set') blockForm(Object.values(S.figs), 4.5, 9.75); else if (kind === 'spike') blockForm(Object.values(S.figs), w[0], 9.75); else if (kind !== 'block') unform(Object.values(S.figs));
      if (!F) return;
      if (kind === 'block' && F.blockHome) { const ms = (a && a.ms) || 360; let hit = null; for (const f of S.opp) if (f.blockHome) { const h = play(f, 'block', [f.blockHome[0], Math.min(8.65, f.blockHome[1])], ms, f === F ? {to: w} : null); if (f === F) hit = h; } unform(S.opp); camAct(F, kind, a); return hit; } // all of them jump together
      unform(S.opp);
      if (kind === 'set') backOff(S.opp, F);
      { const hit = play(F, kind === 'free' ? 'receive' : kind, standAt(F, w, kind), (a && a.ms) || 360, {to: w, plan: !!(a && a.plan)}); camAct(F, kind, a); return hit; }
    },
    // 12.11.2026: a player of ours who plays the ball next (the setter while the ball comes to the receive, the attacker while the
    // set goes up) starts to where his clip will begin, like in the game; his own action then has that much less to go
    prep(id, kind, w) {
      const F = S.figs[id]; if (!F || !w) return;
      const to = standAt(F, w, kind), sk = F.glb && F.glb.game && F.glb.skin;
      let T = to;
      if (sk && o.anim !== false) { const R = rmPlan(F, animKind(kind, {}), to, {to: w}); if (R && R.rm.c != null) T = rmAt(R.rm, 0); }
      F.blockHome = [T[0], F.opp ? Math.min(8.75, T[1]) : Math.max(9.25, T[1])]; F.runD = null; relo(F);
    },
    // the serve's landing spot is known when it leaves the hand: the nearest one of the other side runs there to receive it
    // where a player of ours stands (his spot at the net when he is ready to block)
    posOf(id) { const F = S.figs[id]; return F ? (F.blockHome || F.pos).slice() : null; },
    prepRecv(w) {
      let F = null, best = 1e9; for (const f of S.opp) { const d = Math.hypot(f.pos[0] - w[0], f.pos[1] - w[1]); if (d < best) { best = d; F = f; } }
      if (F) { F.blockHome = standAt(F, w, 'receive'); F.runD = null; relo(F); }
    },
    ballAt(w) { S.ball.a = null; S.ball.v = null; S.ball.p = w.slice(); },
    ballTo(w, ms, h) { if (!ms) { ctl.ballAt(w); return; } S.ball.v = null; S.ball.a = {from: S.ball.p.slice(), to: w.slice(), t0: S.vnow || performance.now(), dur: ms, h: h || 0}; },
    point(mine) {
      unform(Object.values(S.figs)); unform(S.opp);
      REF.sig = {us: !!mine, t0: S.vnow || performance.now()};
      for (const F of Object.values(S.figs)) play(F, mine ? 'cheer' : 'sad', null, 1300);
      for (const F of S.opp) play(F, mine ? 'sad' : 'cheer', null, 1300);
      if (mine) S.cheer = 1;
      camPoint();
    },
    // 20.11.2026: the side that won the point serves next; its server goes to his place behind the line during the celebration, as
    // in the game, where he stands there when his ready motion starts 0.2 s after the ball came down (the server frames); our server
    // is the one in slot 1 when we served, after a side-out the one in slot 2 (he rotates to 1); the other side does not rotate here
    preServe(mine) {
      const keep = !mine || S.serving === 'us', F = (mine ? Object.values(S.figs) : S.opp).find(f => +f.slot === (keep ? 1 : 2));
      if (F) { if (F.clip && F.clip.kind === 'cheer') { F.clip = null; F.loco = null; } F.blockHome = (mine ? o.SERVE_US : o.SERVE_OPP).slice(); F.runD = null; relo(F); } // (he does not celebrate, he goes at once)
    },
    // the game's camera: a court point in the page's picture, the time lost to slow motion (once), its state for tests
    proj: camProj,
    // a promise that resolves when the match clock has run ms further (it stands still in a decision, runs slow in slow motion)
    wait(ms) { return new Promise(res => { if (!S.alive) return res(); (S.waits = S.waits || []).push({t: (S.vnow || S.t0) + Math.max(0, ms || 0), res}); }); },
    clock() { return S.vnow || S.t0; },
    // how long the server still needs to his place behind the line (the serve and its camera start when he stands there)
    // the flight through the hall at the start; how long the match should wait for it (0: with the page's own camera)
    intro() { if (!gcamOn()) return 0; G.intro = {t0: S.vnow || S.t0, cams: START.cams.map(startCam)}; G.cur = null; G.bl = null; G.q = []; return (START.hold + START.blend + 0.3) * 1000 / camSp(); },
    serverMs() { let d = 0; for (const F of Object.values(S.figs).concat(S.opp)) if (F.server && !F.clip) d = Math.max(d, Math.hypot(F.home[0] - F.pos[0], F.home[1] - F.pos[1])); return d > 0.25 ? Math.min(2500, d / (d > 1.4 ? RUN_V : WALK_V) * 1000 + 350) : 0; }, // (20.11.2026: within 0.25 m he does not move, loco; before, 0.35 s were waited for nothing after preServe)
    lastMs() { return S.lastMs || 0; },
    ballPos() { return S.ball.p.slice(); },
    // tests: the clock by hand, with or without drawing
    manual(on) { S.manual = !!on; }, tick(ms, draw) { run(ms, !draw); },
    look(id, v, solo) { S.look = id == null ? null : {id, v: v || [7.5, 0.8, 1.8, 1.3, 26]}; for (const [k, F] of Object.entries(S.figs).concat(S.opp.map((F, i) => [-1 - i, F]))) F.root.vis = !solo || id == null || +k === +id; },
    cam() { return {on: G.on, lens: G.cur ? G.cur.id : -1, E: G.E.slice(), F: G.F.slice(), fov: G.fov, blend: !!G.bl, slow: S.slow ? S.slow.ts : 1, queue: G.q.length}; },
    camSwitch(id) { return gcamOn() && camSwitch(id, G.cur && G.cur.F, G.cur ? G.cur.mz : 1); },
    resize,
    // for tests: how many of our players are drawn as rigged models
    // test hook: the ball and every figure this frame (test/ball3d.js measures how far the ball is from the hands at a contact)
    probe() {
      const one = (F, id) => { let hand = null; const d = F.dbg, sk = F.glb && F.glb.skin; if (d && d.key === 'clip' && d.c != null && sk) { const a = F.clip && F.clip.g && F.clip.g.a, p = a && a.b ? animBall(sk.rig, a, a.c) : null; if (p) { const c = Math.cos(F.yaw), s_ = Math.sin(F.yaw), k = (F.root.s && F.root.s[0]) || 1; hand = [F.pos[0] + (p[0] * c - p[1] * s_) * k, F.pos[1] + (p[0] * s_ + p[1] * c) * k, Math.max(0, animZ(a, a.c)) + p[2] * k]; } } // the feet where they are drawn (12.11.2026, test/slide3d.js measures how far a foot on the floor slides)
      let feet = null; if (sk) { const M = sk.M, bp = sk.rig.bp, c = Math.cos(F.yaw), s_ = Math.sin(F.yaw), k = (F.root.s && F.root.s[0]) || 1, z0 = Math.max(-0.5, (F.pose && F.pose.z) || 0); feet = [16, 20].map(b => { const o = b * 12, X = bp[b * 3], Y = bp[b * 3 + 1], Z = bp[b * 3 + 2], x = M[o] * X + M[o + 1] * Y + M[o + 2] * Z + M[o + 3], y = M[o + 4] * X + M[o + 5] * Y + M[o + 6] * Z + M[o + 7], z = M[o + 8] * X + M[o + 9] * Y + M[o + 10] * Z + M[o + 11]; return [F.pos[0] + (x * c - y * s_) * k, F.pos[1] + (x * s_ + y * c) * k, z0 + z * k]; }); }
      return {id, opp: !!F.opp, pos: F.pos.slice(), yaw: F.yaw, z: (F.pose && F.pose.z) || 0, game: !!(F.glb && F.glb.game), rig: !!sk, clip: F.clip ? (F.clip.kind || '') : null, dbg: d, hand, feet}; };
      return {t: S.vnow, real: S.rnow, ball: S.ball.p.slice(), fly: !!S.ball.a, figs: Object.entries(S.figs).map(([id, F]) => one(F, +id)).concat(S.opp.map((F, i) => one(F, -1 - i)))};
    },
    info() { const f = Object.values(S.figs); return {players: f.length, models: f.filter(F => F.glb).length, rigged: f.filter(F => F.glb && F.glb.skin).length, opp: S.opp.filter(F => F.glb).length, hall: H.ready, ids: f.map(F => F.glb ? F.glb.id || 0 : 0)}; },
    hall: H,
    destroy() { S.alive = false; flushWaits(true); cancelAnimationFrame(S.raf); try { const ext = gl.getExtension('WEBGL_lose_context'); if (ext) ext.loseContext(); } catch (e) { /* ignore */ } canvas.remove(); }
  };
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); S.lost = true; });
  P3D.last = ctl;
  resize(); S.raf = requestAnimationFrame(frame);
  return ctl;
};
})(this);
