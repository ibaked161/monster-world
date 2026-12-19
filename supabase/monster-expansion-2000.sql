-- Monster World: Erweiterung auf 2476 Arten (2475 fangbare).
-- Einmalig im Supabase SQL Editor ausführen. Bestehende Daten bleiben erhalten.
-- Nur Funktionsdefinitionen werden ersetzt, keine Tabellen oder Spielstände gelöscht.
begin;
create or replace function public.mw_clean_monster(p jsonb) returns jsonb
language plpgsql immutable set search_path = public as $$
declare sp text := p ->> 'species'; lv int;
begin
  if sp is null or not (sp = any (array['leafenn','hainfenn','glutling','glutdrak','blubbi','blubbon','honigwirr','honigfuerstin',
     'pilzknirps','pilzmeister','mooskrabb','daemmerflaum','minzhopp','glimmraupe','funkenfalter','zitterigel','donnerigel',
     'wolkenschaf','teichkroet','schleimschneck','rankennatter','hornkaefer','kieselkatz','felsbrock','sturmfalke','glutferkel',
     'glutkeiler','flockenrobbe','gletscherrobbe','raureiffuchs','schattling','mondflatter',
     'flossling','wellenhai','sumpflurch','pingeis','kaiserpingeis','kristallis','kaktling','eichhorni','rindenbaer','florelle',
     'sandskorp','felsbock','maulwurz','magmolch','irrlicht','sturmling','laternfisch',
     'knospling','rosenwacht','kleeotter','kleehain','zapfenzwerg','tannengroll','orchidechse','birkengeist',
     'beerenmops','farnwiesel','aschefloh','ascheklaue','funkenmarder','brandmarder','kohlenkrabbe','schmelzkrabbe',
     'sonnenskink','glutgeier','ofenmaus','fackelfant','tropfenkoala','flutkoala','perlnudel','perlwyrm',
     'muschelkind','riffpanzer','quellpanda','schaumrochen','seifenqualle','schilfente','seidenpunkt','seidenschwinge',
     'lackameise','panzerameise','blattzikade','chorzikade','glanzlibelle','tropfenspinne','bernsteinlaus','moosmantis',
     'granithamster','granitkoloss','kieselschuppe','basaltwall','quarzkitz','quarzgeweih','sandgolem','obsidianeule',
     'marmormaul','dornfossil','windspatz','wirbelfeder','wolkendachs','himmelsdachs','papierdrache','fahnenwyrm',
     'mondkauz','segelmaki','nimbusgeist','luftkrake','voltmaus','voltknall','spulenmolch','induktivyrm',
     'stromhase','blitzlaeufer','lampenfrosch','funkenkoi','akkuwicht','magnetkrabb','schneemaus','frostnager',
     'eissprotte','schollenwyrm','frostluchs','gletscherluchs','hagelhirsch','polarmotte','reifpanda','eiskiesel',
     'sumpfknolle','morastwacht','moorlampion','moorkron','korallich','korallenhain','algenhund','nebelpilz',
     'wuestenrose','glowfarn','sternwelpe','kosmowacht','kristallgreif','prismagreif','mondhorn','nachtgalopp',
     'sonnenphoenix','felswyvern','polarwyrm','donnerrabe',
     'mw151','mw152','mw153','mw154','mw155','mw156','mw157','mw158','mw159','mw160','mw161','mw162','mw163','mw164','mw165','mw166','mw167','mw168','mw169','mw170',
     'mw171','mw172','mw173','mw174','mw175','mw176','mw177','mw178','mw179','mw180','mw181','mw182','mw183','mw184','mw185','mw186','mw187','mw188','mw189','mw190',
     'mw191','mw192','mw193','mw194','mw195','mw196','mw197','mw198','mw199','mw200','mw201','mw202','mw203','mw204','mw205','mw206','mw207','mw208','mw209','mw210',
     'mw211','mw212','mw213','mw214','mw215','mw216','mw217','mw218','mw219','mw220','mw221','mw222','mw223','mw224','mw225','mw226','mw227','mw228','mw229','mw230',
     'mw231','mw232','mw233','mw234','mw235','mw236','mw237','mw238','mw239','mw240','mw241','mw242','mw243','mw244','mw245','mw246','mw247','mw248','mw249','mw250',
     'mw251','mw252','mw253','mw254','mw255','mw256','mw257','mw258','mw259','mw260','mw261','mw262','mw263','mw264','mw265','mw266','mw267','mw268','mw269','mw270',
     'mw271','mw272','mw273','mw274','mw275','mw276','mw277','mw278','mw279','mw280','mw281','mw282','mw283','mw284','mw285','mw286','mw287','mw288','mw289','mw290',
     'mw291','mw292','mw293','mw294','mw295','mw296','mw297','mw298','mw299','mw300','mw301','mw302','mw303','mw304','mw305','mw306','mw307','mw308','mw309','mw310',
     'mw311','mw312','mw313','mw314','mw315','mw316','mw317','mw318','mw319','mw320','mw321','mw322','mw323','mw324','mw325','mw326','mw327','mw328','mw329','mw330',
     'mw331','mw332','mw333','mw334','mw335','mw336','mw337','mw338','mw339','mw340','mw341','mw342','mw343','mw344','mw345','mw346','mw347','mw348','mw349','mw350',
     'mw351','mw352','mw353','mw354','mw355','mw356','mw357','mw358','mw359','mw360','mw361','mw362','mw363','mw364','mw365','mw366','mw367','mw368','mw369','mw370',
     'mw371','mw372','mw373','mw374','mw375','mw376','mw377','mw378','mw379','mw380','mw381','mw382','mw383','mw384','mw385','mw386','mw387','mw388','mw389','mw390',
     'mw391','mw392','mw393','mw394','mw395','mw396','mw397','mw398','mw399','mw400','mw401','mw402','mw403','mw404','mw405','mw406','mw407','mw408','mw409','mw410',
     'mw411','mw412','mw413','mw414','mw415','mw416','mw417','mw418','mw419','mw420','mw421','mw422','mw423','mw424','mw425','mw426','mw427','mw428','mw429','mw430',
     'mw431','mw432','mw433','mw434','mw435','mw436','mw437','mw438','mw439','mw440','mw441','mw442','mw443','mw444','mw445','mw446','mw447','mw448','mw449','mw450',
     'mw451','mw452','mw453','mw454','mw455','mw456','mw457','mw458','mw459','mw460','mw461','mw462','mw463','mw464','mw465','mw466','mw467','mw468','mw469','mw470',
     'mw471','mw472','mw473','mw474','mw475','mw476','mw477','mw478','mw479','mw480','mw481','mw482','mw483','mw484','mw485','mw486','mw487','mw488','mw489','mw490',
     'mw491','mw492','mw493','mw494','mw495','mw496','mw497','mw498','mw499','mw500','mw501','mw502','mw503','mw504','mw505','mw506','mw507','mw508','mw509','mw510',
     'mw511','mw512','mw513','mw514','mw515','mw516','mw517','mw518','mw519','mw520','mw521','mw522','mw523','mw524','mw525','mw526','mw527','mw528','mw529','mw530',
     'mw531','mw532','mw533','mw534','mw535','mw536','mw537','mw538','mw539','mw540','mw541','mw542','mw543','mw544','mw545','mw546','mw547','mw548','mw549','mw550',
     'mw551','mw552','mw553','mw554','mw555','mw556','mw557','mw558','mw559','mw560','mw561','mw562','mw563','mw564','mw565','mw566','mw567','mw568','mw569','mw570',
     'mw571','mw572','mw573','mw574','mw575','mw576','mw577','mw578','mw579','mw580','mw581','mw582','mw583','mw584','mw585','mw586','mw587','mw588','mw589','mw590',
     'mw591','mw592','mw593','mw594','mw595','mw596','mw597','mw598','mw599','mw600','mw601','mw602','mw603','mw604','mw605','mw606','mw607','mw608','mw609','mw610',
     'mw611','mw612','mw613','mw614','mw615','mw616','mw617','mw618','mw619','mw620','mw621','mw622','mw623','mw624','mw625','mw626','mw627','mw628','mw629','mw630',
     'mw631','mw632','mw633','mw634','mw635','mw636','mw637','mw638','mw639','mw640','mw641','mw642','mw643','mw644','mw645','mw646','mw647','mw648','mw649','mw650',
     'mx0001','mx0002','mx0003','mx0004','mx0005','mx0006','mx0007','mx0008','mx0009','mx0010','mx0011','mx0012','mx0013','mx0014','mx0015','mx0016',
     'mx0017','mx0018','mx0019','mx0020','mx0021','mx0022','mx0023','mx0024','mx0025','mx0026','mx0027','mx0028','mx0029','mx0030','mx0031','mx0032',
     'mx0033','mx0034','mx0035','mx0036','mx0037','mx0038','mx0039','mx0040','mx0041','mx0042','mx0043','mx0044','mx0045','mx0046','mx0047','mx0048',
     'mx0049','mx0050','mx0051','mx0052','mx0053','mx0054','mx0055','mx0056','mx0057','mx0058','mx0059','mx0060','mx0061','mx0062','mx0063','mx0064',
     'mx0065','mx0066','mx0067','mx0068','mx0069','mx0070','mx0071','mx0072','mx0073','mx0074','mx0075','mx0076','mx0077','mx0078','mx0079','mx0080',
     'mx0081','mx0082','mx0083','mx0084','mx0085','mx0086','mx0087','mx0088','mx0089','mx0090','mx0091','mx0092','mx0093','mx0094','mx0095','mx0096',
     'mx0097','mx0098','mx0099','mx0100','mx0101','mx0102','mx0103','mx0104','mx0105','mx0106','mx0107','mx0108','mx0109','mx0110','mx0111','mx0112',
     'mx0113','mx0114','mx0115','mx0116','mx0117','mx0118','mx0119','mx0120','mx0121','mx0122','mx0123','mx0124','mx0125','mx0126','mx0127','mx0128',
     'mx0129','mx0130','mx0131','mx0132','mx0133','mx0134','mx0135','mx0136','mx0137','mx0138','mx0139','mx0140','mx0141','mx0142','mx0143','mx0144',
     'mx0145','mx0146','mx0147','mx0148','mx0149','mx0150','mx0151','mx0152','mx0153','mx0154','mx0155','mx0156','mx0157','mx0158','mx0159','mx0160',
     'mx0161','mx0162','mx0163','mx0164','mx0165','mx0166','mx0167','mx0168','mx0169','mx0170','mx0171','mx0172','mx0173','mx0174','mx0175','mx0176',
     'mx0177','mx0178','mx0179','mx0180','mx0181','mx0182','mx0183','mx0184','mx0185','mx0186','mx0187','mx0188','mx0189','mx0190','mx0191','mx0192',
     'mx0193','mx0194','mx0195','mx0196','mx0197','mx0198','mx0199','mx0200','mx0201','mx0202','mx0203','mx0204','mx0205','mx0206','mx0207','mx0208',
     'mx0209','mx0210','mx0211','mx0212','mx0213','mx0214','mx0215','mx0216','mx0217','mx0218','mx0219','mx0220','mx0221','mx0222','mx0223','mx0224',
     'mx0225','mx0226','mx0227','mx0228','mx0229','mx0230','mx0231','mx0232','mx0233','mx0234','mx0235','mx0236','mx0237','mx0238','mx0239','mx0240',
     'mx0241','mx0242','mx0243','mx0244','mx0245','mx0246','mx0247','mx0248','mx0249','mx0250','mx0251','mx0252','mx0253','mx0254','mx0255','mx0256',
     'mx0257','mx0258','mx0259','mx0260','mx0261','mx0262','mx0263','mx0264','mx0265','mx0266','mx0267','mx0268','mx0269','mx0270','mx0271','mx0272',
     'mx0273','mx0274','mx0275','mx0276','mx0277','mx0278','mx0279','mx0280','mx0281','mx0282','mx0283','mx0284','mx0285','mx0286','mx0287','mx0288',
     'mx0289','mx0290','mx0291','mx0292','mx0293','mx0294','mx0295','mx0296','mx0297','mx0298','mx0299','mx0300','mx0301','mx0302','mx0303','mx0304',
     'mx0305','mx0306','mx0307','mx0308','mx0309','mx0310','mx0311','mx0312','mx0313','mx0314','mx0315','mx0316','mx0317','mx0318','mx0319','mx0320',
     'mx0321','mx0322','mx0323','mx0324','mx0325','mx0326','mx0327','mx0328','mx0329','mx0330','mx0331','mx0332','mx0333','mx0334','mx0335','mx0336',
     'mx0337','mx0338','mx0339','mx0340','mx0341','mx0342','mx0343','mx0344','mx0345','mx0346','mx0347','mx0348','mx0349','mx0350','mx0351','mx0352',
     'mx0353','mx0354','mx0355','mx0356','mx0357','mx0358','mx0359','mx0360','mx0361','mx0362','mx0363','mx0364','mx0365','mx0366','mx0367','mx0368',
     'mx0369','mx0370','mx0371','mx0372','mx0373','mx0374','mx0375','mx0376','mx0377','mx0378','mx0379','mx0380','mx0381','mx0382','mx0383','mx0384',
     'mx0385','mx0386','mx0387','mx0388','mx0389','mx0390','mx0391','mx0392','mx0393','mx0394','mx0395','mx0396','mx0397','mx0398','mx0399','mx0400',
     'mx0401','mx0402','mx0403','mx0404','mx0405','mx0406','mx0407','mx0408','mx0409','mx0410','mx0411','mx0412','mx0413','mx0414','mx0415','mx0416',
     'mx0417','mx0418','mx0419','mx0420','mx0421','mx0422','mx0423','mx0424','mx0425','mx0426','mx0427','mx0428','mx0429','mx0430','mx0431','mx0432',
     'mx0433','mx0434','mx0435','mx0436','mx0437','mx0438','mx0439','mx0440','mx0441','mx0442','mx0443','mx0444','mx0445','mx0446','mx0447','mx0448',
     'mx0449','mx0450','mx0451','mx0452','mx0453','mx0454','mx0455','mx0456','mx0457','mx0458','mx0459','mx0460','mx0461','mx0462','mx0463','mx0464',
     'mx0465','mx0466','mx0467','mx0468','mx0469','mx0470','mx0471','mx0472','mx0473','mx0474','mx0475','mx0476','mx0477','mx0478','mx0479','mx0480',
     'mx0481','mx0482','mx0483','mx0484','mx0485','mx0486','mx0487','mx0488','mx0489','mx0490','mx0491','mx0492','mx0493','mx0494','mx0495','mx0496',
     'mx0497','mx0498','mx0499','mx0500','mx0501','mx0502','mx0503','mx0504','mx0505','mx0506','mx0507','mx0508','mx0509','mx0510','mx0511','mx0512',
     'mx0513','mx0514','mx0515','mx0516','mx0517','mx0518','mx0519','mx0520','mx0521','mx0522','mx0523','mx0524','mx0525','mx0526','mx0527','mx0528',
     'mx0529','mx0530','mx0531','mx0532','mx0533','mx0534','mx0535','mx0536','mx0537','mx0538','mx0539','mx0540','mx0541','mx0542','mx0543','mx0544',
     'mx0545','mx0546','mx0547','mx0548','mx0549','mx0550','mx0551','mx0552','mx0553','mx0554','mx0555','mx0556','mx0557','mx0558','mx0559','mx0560',
     'mx0561','mx0562','mx0563','mx0564','mx0565','mx0566','mx0567','mx0568','mx0569','mx0570','mx0571','mx0572','mx0573','mx0574','mx0575','mx0576',
     'mx0577','mx0578','mx0579','mx0580','mx0581','mx0582','mx0583','mx0584','mx0585','mx0586','mx0587','mx0588','mx0589','mx0590','mx0591','mx0592',
     'mx0593','mx0594','mx0595','mx0596','mx0597','mx0598','mx0599','mx0600','mx0601','mx0602','mx0603','mx0604','mx0605','mx0606','mx0607','mx0608',
     'mx0609','mx0610','mx0611','mx0612','mx0613','mx0614','mx0615','mx0616','mx0617','mx0618','mx0619','mx0620','mx0621','mx0622','mx0623','mx0624',
     'mx0625','mx0626','mx0627','mx0628','mx0629','mx0630','mx0631','mx0632','mx0633','mx0634','mx0635','mx0636','mx0637','mx0638','mx0639','mx0640',
     'mx0641','mx0642','mx0643','mx0644','mx0645','mx0646','mx0647','mx0648','mx0649','mx0650','mx0651','mx0652','mx0653','mx0654','mx0655','mx0656',
     'mx0657','mx0658','mx0659','mx0660','mx0661','mx0662','mx0663','mx0664','mx0665','mx0666','mx0667','mx0668','mx0669','mx0670','mx0671','mx0672',
     'mx0673','mx0674','mx0675','mx0676','mx0677','mx0678','mx0679','mx0680','mx0681','mx0682','mx0683','mx0684','mx0685','mx0686','mx0687','mx0688',
     'mx0689','mx0690','mx0691','mx0692','mx0693','mx0694','mx0695','mx0696','mx0697','mx0698','mx0699','mx0700','mx0701','mx0702','mx0703','mx0704',
     'mx0705','mx0706','mx0707','mx0708','mx0709','mx0710','mx0711','mx0712','mx0713','mx0714','mx0715','mx0716','mx0717','mx0718','mx0719','mx0720',
     'mx0721','mx0722','mx0723','mx0724','mx0725','mx0726','mx0727','mx0728','mx0729','mx0730','mx0731','mx0732','mx0733','mx0734','mx0735','mx0736',
     'mx0737','mx0738','mx0739','mx0740','mx0741','mx0742','mx0743','mx0744','mx0745','mx0746','mx0747','mx0748','mx0749','mx0750','mx0751','mx0752',
     'mx0753','mx0754','mx0755','mx0756','mx0757','mx0758','mx0759','mx0760','mx0761','mx0762','mx0763','mx0764','mx0765','mx0766','mx0767','mx0768',
     'mx0769','mx0770','mx0771','mx0772','mx0773','mx0774','mx0775','mx0776','mx0777','mx0778','mx0779','mx0780','mx0781','mx0782','mx0783','mx0784',
     'mx0785','mx0786','mx0787','mx0788','mx0789','mx0790','mx0791','mx0792','mx0793','mx0794','mx0795','mx0796','mx0797','mx0798','mx0799','mx0800',
     'mx0801','mx0802','mx0803','mx0804','mx0805','mx0806','mx0807','mx0808','mx0809','mx0810','mx0811','mx0812','mx0813','mx0814','mx0815','mx0816',
     'mx0817','mx0818','mx0819','mx0820','mx0821','mx0822','mx0823','mx0824','mx0825','mx0826','mx0827','mx0828','mx0829','mx0830','mx0831','mx0832',
     'mx0833','mx0834','mx0835','mx0836','mx0837','mx0838','mx0839','mx0840','mx0841','mx0842','mx0843','mx0844','mx0845','mx0846','mx0847','mx0848',
     'mx0849','mx0850','mx0851','mx0852','mx0853','mx0854','mx0855','mx0856','mx0857','mx0858','mx0859','mx0860','mx0861','mx0862','mx0863','mx0864',
     'mx0865','mx0866','mx0867','mx0868','mx0869','mx0870','mx0871','mx0872','mx0873','mx0874','mx0875','mx0876','mx0877','mx0878','mx0879','mx0880',
     'mx0881','mx0882','mx0883','mx0884','mx0885','mx0886','mx0887','mx0888','mx0889','mx0890','mx0891','mx0892','mx0893','mx0894','mx0895','mx0896',
     'mx0897','mx0898','mx0899','mx0900','mx0901','mx0902','mx0903','mx0904','mx0905','mx0906','mx0907','mx0908','mx0909','mx0910','mx0911','mx0912',
     'mx0913','mx0914','mx0915','mx0916','mx0917','mx0918','mx0919','mx0920','mx0921','mx0922','mx0923','mx0924','mx0925','mx0926','mx0927','mx0928',
     'mx0929','mx0930','mx0931','mx0932','mx0933','mx0934','mx0935','mx0936','mx0937','mx0938','mx0939','mx0940','mx0941','mx0942','mx0943','mx0944',
     'mx0945','mx0946','mx0947','mx0948','mx0949','mx0950','mx0951','mx0952','mx0953','mx0954','mx0955','mx0956','mx0957','mx0958','mx0959','mx0960',
     'mx0961','mx0962','mx0963','mx0964','mx0965','mx0966','mx0967','mx0968','mx0969','mx0970','mx0971','mx0972','mx0973','mx0974','mx0975','mx0976',
     'mx0977','mx0978','mx0979','mx0980','mx0981','mx0982','mx0983','mx0984','mx0985','mx0986','mx0987','mx0988','mx0989','mx0990','mx0991','mx0992',
     'mx0993','mx0994','mx0995','mx0996','mx0997','mx0998','mx0999','mx1000','mx1001','mx1002','mx1003','mx1004','mx1005','mx1006','mx1007','mx1008',
     'mx1009','mx1010','mx1011','mx1012','mx1013','mx1014','mx1015','mx1016','mx1017','mx1018','mx1019','mx1020','mx1021','mx1022','mx1023','mx1024',
     'mx1025','mx1026','mx1027','mx1028','mx1029','mx1030','mx1031','mx1032','mx1033','mx1034','mx1035','mx1036','mx1037','mx1038','mx1039','mx1040',
     'mx1041','mx1042','mx1043','mx1044','mx1045','mx1046','mx1047','mx1048','mx1049','mx1050','mx1051','mx1052','mx1053','mx1054','mx1055','mx1056',
     'mx1057','mx1058','mx1059','mx1060','mx1061','mx1062','mx1063','mx1064','mx1065','mx1066','mx1067','mx1068','mx1069','mx1070','mx1071','mx1072',
     'mx1073','mx1074','mx1075','mx1076','mx1077','mx1078','mx1079','mx1080','mx1081','mx1082','mx1083','mx1084','mx1085','mx1086','mx1087','mx1088',
     'mx1089','mx1090','mx1091','mx1092','mx1093','mx1094','mx1095','mx1096','mx1097','mx1098','mx1099','mx1100','mx1101','mx1102','mx1103','mx1104',
     'mx1105','mx1106','mx1107','mx1108','mx1109','mx1110','mx1111','mx1112','mx1113','mx1114','mx1115','mx1116','mx1117','mx1118','mx1119','mx1120',
     'mx1121','mx1122','mx1123','mx1124','mx1125','mx1126','mx1127','mx1128','mx1129','mx1130','mx1131','mx1132','mx1133','mx1134','mx1135','mx1136',
     'mx1137','mx1138','mx1139','mx1140','mx1141','mx1142','mx1143','mx1144','mx1145','mx1146','mx1147','mx1148','mx1149','mx1150','mx1151','mx1152',
     'mx1153','mx1154','mx1155','mx1156','mx1157','mx1158','mx1159','mx1160','mx1161','mx1162','mx1163','mx1164','mx1165','mx1166','mx1167','mx1168',
     'mx1169','mx1170','mx1171','mx1172','mx1173','mx1174','mx1175','mx1176','mx1177','mx1178','mx1179','mx1180','mx1181','mx1182','mx1183','mx1184',
     'mx1185','mx1186','mx1187','mx1188','mx1189','mx1190','mx1191','mx1192','mx1193','mx1194','mx1195','mx1196','mx1197','mx1198','mx1199','mx1200',
     'mx1201','mx1202','mx1203','mx1204','mx1205','mx1206','mx1207','mx1208','mx1209','mx1210','mx1211','mx1212','mx1213','mx1214','mx1215','mx1216',
     'mx1217','mx1218','mx1219','mx1220','mx1221','mx1222','mx1223','mx1224','mx1225','mx1226','mx1227','mx1228','mx1229','mx1230','mx1231','mx1232',
     'mx1233','mx1234','mx1235','mx1236','mx1237','mx1238','mx1239','mx1240','mx1241','mx1242','mx1243','mx1244','mx1245','mx1246','mx1247','mx1248',
     'mx1249','mx1250','mx1251','mx1252','mx1253','mx1254','mx1255','mx1256','mx1257','mx1258','mx1259','mx1260','mx1261','mx1262','mx1263','mx1264',
     'mx1265','mx1266','mx1267','mx1268','mx1269','mx1270','mx1271','mx1272','mx1273','mx1274','mx1275','mx1276','mx1277','mx1278','mx1279','mx1280',
     'mx1281','mx1282','mx1283','mx1284','mx1285','mx1286','mx1287','mx1288','mx1289','mx1290','mx1291','mx1292','mx1293','mx1294','mx1295','mx1296',
     'mx1297','mx1298','mx1299','mx1300','mx1301','mx1302','mx1303','mx1304','mx1305','mx1306','mx1307','mx1308','mx1309','mx1310','mx1311','mx1312',
     'mx1313','mx1314','mx1315','mx1316','mx1317','mx1318','mx1319','mx1320','mx1321','mx1322','mx1323','mx1324','mx1325','mx1326','mx1327','mx1328',
     'mx1329','mx1330','mx1331','mx1332','mx1333','mx1334','mx1335','mx1336','mx1337','mx1338','mx1339','mx1340','mx1341','mx1342','mx1343','mx1344',
     'mx1345','mx1346','mx1347','mx1348','mx1349','mx1350','mx1351','mx1352','mx1353','mx1354','mx1355','mx1356','mx1357','mx1358','mx1359','mx1360',
     'mx1361','mx1362','mx1363','mx1364','mx1365','mx1366','mx1367','mx1368','mx1369','mx1370','mx1371','mx1372','mx1373','mx1374','mx1375','mx1376',
     'mx1377','mx1378','mx1379','mx1380','mx1381','mx1382','mx1383','mx1384','mx1385','mx1386','mx1387','mx1388','mx1389','mx1390','mx1391','mx1392',
     'mx1393','mx1394','mx1395','mx1396','mx1397','mx1398','mx1399','mx1400','mx1401','mx1402','mx1403','mx1404','mx1405','mx1406','mx1407','mx1408',
     'mx1409','mx1410','mx1411','mx1412','mx1413','mx1414','mx1415','mx1416','mx1417','mx1418','mx1419','mx1420','mx1421','mx1422','mx1423','mx1424',
     'mx1425','mx1426','mx1427','mx1428','mx1429','mx1430','mx1431','mx1432','mx1433','mx1434','mx1435','mx1436','mx1437','mx1438','mx1439','mx1440',
     'mx1441','mx1442','mx1443','mx1444','mx1445','mx1446','mx1447','mx1448','mx1449','mx1450','mx1451','mx1452','mx1453','mx1454','mx1455','mx1456',
     'mx1457','mx1458','mx1459','mx1460','mx1461','mx1462','mx1463','mx1464','mx1465','mx1466','mx1467','mx1468','mx1469','mx1470','mx1471','mx1472',
     'mx1473','mx1474','mx1475','mx1476','mx1477','mx1478','mx1479','mx1480','mx1481','mx1482','mx1483','mx1484','mx1485','mx1486','mx1487','mx1488',
     'mx1489','mx1490','mx1491','mx1492','mx1493','mx1494','mx1495','mx1496','mx1497','mx1498','mx1499','mx1500','mx1501','mx1502','mx1503','mx1504',
     'mx1505','mx1506','mx1507','mx1508','mx1509','mx1510','mx1511','mx1512','mx1513','mx1514','mx1515','mx1516','mx1517','mx1518','mx1519','mx1520',
     'mx1521','mx1522','mx1523','mx1524','mx1525','mx1526','mx1527','mx1528','mx1529','mx1530','mx1531','mx1532','mx1533','mx1534','mx1535','mx1536',
     'mx1537','mx1538','mx1539','mx1540','mx1541','mx1542','mx1543','mx1544','mx1545','mx1546','mx1547','mx1548','mx1549','mx1550','mx1551','mx1552',
     'mx1553','mx1554','mx1555','mx1556','mx1557','mx1558','mx1559','mx1560','mx1561','mx1562','mx1563','mx1564','mx1565','mx1566','mx1567','mx1568',
     'mx1569','mx1570','mx1571','mx1572','mx1573','mx1574','mx1575','mx1576','mx1577','mx1578','mx1579','mx1580','mx1581','mx1582','mx1583','mx1584',
     'mx1585','mx1586','mx1587','mx1588','mx1589','mx1590','mx1591','mx1592','mx1593','mx1594','mx1595','mx1596','mx1597','mx1598','mx1599','mx1600',
     'mx1601','mx1602','mx1603','mx1604','mx1605','mx1606','mx1607','mx1608','mx1609','mx1610','mx1611','mx1612','mx1613','mx1614','mx1615','mx1616',
     'mx1617','mx1618','mx1619','mx1620','mx1621','mx1622','mx1623','mx1624','mx1625','mx1626','mx1627','mx1628','mx1629','mx1630','mx1631','mx1632',
     'mx1633','mx1634','mx1635','mx1636','mx1637','mx1638','mx1639','mx1640','mx1641','mx1642','mx1643','mx1644','mx1645','mx1646','mx1647','mx1648',
     'mx1649','mx1650','mx1651','mx1652','mx1653','mx1654','mx1655','mx1656','mx1657','mx1658','mx1659','mx1660','mx1661','mx1662','mx1663','mx1664',
     'mx1665','mx1666','mx1667','mx1668','mx1669','mx1670','mx1671','mx1672','mx1673','mx1674','mx1675','mx1676','mx1677','mx1678','mx1679','mx1680',
     'mx1681','mx1682','mx1683','mx1684','mx1685','mx1686','mx1687','mx1688','mx1689','mx1690','mx1691','mx1692','mx1693','mx1694','mx1695','mx1696',
     'mx1697','mx1698','mx1699','mx1700','mx1701','mx1702','mx1703','mx1704','mx1705','mx1706','mx1707','mx1708','mx1709','mx1710','mx1711','mx1712',
     'mx1713','mx1714','mx1715','mx1716','mx1717','mx1718','mx1719','mx1720','mx1721','mx1722','mx1723','mx1724','mx1725','mx1726','mx1727','mx1728',
     'mx1729','mx1730','mx1731','mx1732','mx1733','mx1734','mx1735','mx1736','mx1737','mx1738','mx1739','mx1740','mx1741','mx1742','mx1743','mx1744',
     'mx1745','mx1746','mx1747','mx1748','mx1749','mx1750','mx1751','mx1752','mx1753','mx1754','mx1755','mx1756','mx1757','mx1758','mx1759','mx1760',
     'mx1761','mx1762','mx1763','mx1764','mx1765','mx1766','mx1767','mx1768','mx1769','mx1770','mx1771','mx1772','mx1773','mx1774','mx1775','mx1776',
     'mx1777','mx1778','mx1779','mx1780','mx1781','mx1782','mx1783','mx1784','mx1785','mx1786','mx1787','mx1788','mx1789','mx1790','mx1791','mx1792',
     'mx1793','mx1794','mx1795','mx1796','mx1797','mx1798','mx1799','mx1800','mx1801','mx1802','mx1803','mx1804','mx1805','mx1806','mx1807','mx1808',
     'mx1809','mx1810','mx1811','mx1812','mx1813','mx1814','mx1815','mx1816','mx1817','mx1818','mx1819','mx1820','mx1821','mx1822','mx1823','mx1824',
     'mx1825','mx1826'])) then
    raise exception 'Ungültiges Monster';
  end if;
  begin lv := (p ->> 'level')::int; exception when others then lv := null; end;
  if lv is null or lv < 1 or lv > 250 then raise exception 'Ungültiges Level'; end if;
  return jsonb_build_object('species', sp, 'level', lv, 'shiny', coalesce((p ->> 'shiny')::boolean, false));
end;
$$;
revoke execute on function public.mw_clean_monster(jsonb) from public, anon, authenticated;

create or replace function public.mw_submit(
  p_player uuid, p_secret text, p_name text, p_gender text,
  p_caught integer, p_fights integer, p_wins integer, p_species integer, p_places integer
) returns void
language plpgsql security definer set search_path = public, extensions as $$
declare
  r     public.mw_leaderboard;
  h     text := encode(extensions.digest(coalesce(p_secret, ''), 'sha256'), 'hex');
  n     text := public.mw_clean_name(p_name);
  secs  double precision;
  ip    text;
  ohash text;
  f int; c int; w int; s int; p int;
begin
  if char_length(coalesce(p_secret, '')) < 20 then raise exception 'Ungültiger Schlüssel'; end if;
  if least(p_caught, p_fights, p_wins, p_species, p_places) is null or least(p_caught, p_fights, p_wins, p_species, p_places) < 0 then
    raise exception 'Ungültige Werte';
  end if;

  select * into r from public.mw_leaderboard where player_id = p_player;

  if not found then
    if char_length(n) < 2 then raise exception 'Name zu kurz'; end if;
    if public.ps_name_bad(p_name) or public.ps_name_bad(n) then raise exception 'Name nicht erlaubt'; end if;
    perform pg_advisory_xact_lock(hashtext('monster-world-name:' || lower(n)));
    if exists (select 1 from public.mw_leaderboard where lower(name) = lower(n)) then raise exception 'Name schon vergeben'; end if;
    ip := split_part(coalesce(current_setting('request.headers', true)::json ->> 'cf-connecting-ip',
                              current_setting('request.headers', true)::json ->> 'x-forwarded-for', ''), ',', 1);
    ohash := encode(extensions.digest('monster-world:' || trim(ip), 'sha256'), 'hex');
    if trim(ip) <> '' and (select count(*) from public.mw_leaderboard
        where origin_hash = ohash and created_at > now() - interval '1 day') >= 5 then
      raise exception 'Zu viele neue Spieler von diesem Anschluss';
    end if;
    -- Start-Werte begrenzen (bestehende Spielstände dürfen etwas mitbringen)
    f := least(p_fights, 300); c := least(p_caught, f, 2476); w := least(p_wins, f);
    s := least(p_species, c + 1, 2475); p := least(p_places, 30);
    insert into public.mw_leaderboard (player_id, secret_hash, name, gender, caught, fights, wins, species, places, origin_hash)
    values (p_player, h, n, case when p_gender = 'w' then 'w' else 'm' end, c, f, w, s, p, ohash);
    return;
  end if;

  if r.secret_hash <> h then raise exception 'Falscher Schlüssel'; end if;
  secs := extract(epoch from now() - r.updated_at);
  if secs < 10 then return; end if;

  -- Ein Kampf dauert mindestens ein paar Sekunden: höchstens 1 Kampf pro 3 Sekunden
  f := greatest(r.fights, least(p_fights, r.fights + 3 + floor(secs / 3)::int));
  c := greatest(r.caught, least(p_caught, r.caught + 2 + floor(secs / 5)::int, f));
  w := greatest(r.wins, least(p_wins, f));
  s := greatest(r.species, least(p_species, r.species + 2 + floor(secs / 20)::int, c + 1, 2475));
  p := greatest(r.places, least(p_places, r.places + 1 + floor(secs / 20)::int));

  update public.mw_leaderboard set caught = c, fights = f, wins = w, species = s, places = p, updated_at = now()
  where player_id = p_player;
end;
$$;
revoke execute on function public.mw_submit(uuid, text, text, text, integer, integer, integer, integer, integer) from public;
grant execute on function public.mw_submit(uuid, text, text, text, integer, integer, integer, integer, integer) to anon, authenticated;
commit;


