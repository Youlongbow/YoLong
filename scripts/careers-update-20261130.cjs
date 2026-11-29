// RAVEN careers dated update. Public job metadata only. Preserve all prior records.
const fs=require('node:fs'), path=require('node:path');
const updates=[
  {
    "title": "全球安全顾问 · Global Security Advisor — INSO",
    "category": "ngo",
    "region": "荷兰",
    "employerType": "国际组织／NGO",
    "deadline": "2026-12-04",
    "aliases": [
      "global security advisor",
      "全球安全顾问"
    ],
    "employer": [
      "inso",
      "international ngo safety"
    ],
    "place": [
      "netherlands",
      "荷兰",
      "海牙",
      "the hague"
    ],
    "url": "https://unglobaljobs.com/jobs/reliefweb/4238282",
    "body": "雇主、地点：国际非政府组织安全机构（INSO）；荷兰海牙。总部岗位。2026年11月13日发布，12月4日截止。\n<b>岗位职责</b>\n• 协助各国办公室落实全球安全、危机管理和组织风险管理制度。\n• 识别安全管理能力缺口，协同国家管理层和培训负责人制定改进措施。\n• 协调危机管理团队的工作及组织层面的应急准备。\n<b>任职要求</b>\n• 至少5年人道主义安全管理经验，其中至少3年直接支持不安全或冲突后环境中的一线非政府组织。\n<b>招聘公告与申请入口</b>\n[查看INSO招聘列表](https://ngosafety.org/our-vacancies/)\n[查看岗位详情](https://unglobaljobs.com/jobs/reliefweb/4238282)"
  },
  {
    "title": "安全官 · Security Officer (LICA-8) — UNOPS",
    "category": "ngo",
    "region": "缅甸",
    "employerType": "国际组织／NGO",
    "deadline": "2026-12-01",
    "aliases": [
      "security officer",
      "安全官"
    ],
    "employer": [
      "unops",
      "联合国项目事务署"
    ],
    "place": [
      "yangon",
      "仰光",
      "缅甸",
      "myanmar"
    ],
    "url": "https://careers.unops.org/careersmarketplace/JobDetail/Security-Officer/5147",
    "body": "雇主、地点：联合国项目事务署（UNOPS）；缅甸仰光。LICA-8，本地招聘合同。2026年11月17日发布，12月1日截止。\n<b>岗位职责</b>\n• 支持安全风险评估与缓解计划，将安全要求纳入项目计划、预算和实施。\n• 协助制定及审查办公室安全计划、业务连续性和应急安排。\n• 与UNDSS协调，开展事件报告、员工安全培训和应急演练。\n<b>任职要求</b>\n• 具备安全管理、执法或军队相关工作经验；英语和缅甸语流利。\n• 本地招聘岗位，具体学历及经验年限见官方公告。\n<b>招聘公告与申请入口</b>\n[UNOPS招聘公告](https://careers.unops.org/careersmarketplace/JobDetail/Security-Officer/5147)\n[岗位详情备查](https://www.impactpool.org/jobs/1248300)"
  },
  {
    "title": "国家安全经理 · Country Security Manager — Acted",
    "category": "ngo",
    "region": "叙利亚",
    "employerType": "国际组织／NGO",
    "aliases": [
      "country security manager",
      "国家安全经理"
    ],
    "employer": [
      "acted"
    ],
    "place": [
      "syria",
      "damascus",
      "叙利亚",
      "大马士革"
    ],
    "url": "https://www.acted.org/en/jobs/syria-country-security-manager-damascus/",
    "body": "雇主、地点：Acted；叙利亚大马士革。6个月固定期限合同，计划2027年1月到岗。官网列为开放岗位，具体截止日期见申请入口。\n<b>岗位职责</b>\n• 监督机构办公场所和项目点的日常安全管理。\n• 持续监测并评估所在国安全形势，审查和实施机构安全管理制度及程序。\n<b>任职要求</b>\n• 详细学历、语言和经验条件以雇主岗位公告为准。\n<b>招聘公告与申请入口</b>\n[Acted官方岗位](https://www.acted.org/en/jobs/syria-country-security-manager-damascus/)"
  },
  {
    "title": "高级人道主义准入与安全经理 · Senior Humanitarian Access, Safety & Security Manager — IRC",
    "category": "ngo",
    "region": "乌克兰",
    "employerType": "国际组织／NGO",
    "deadline": "2026-12-09",
    "aliases": [
      "senior humanitarian access",
      "高级人道主义"
    ],
    "employer": [
      "irc",
      "international rescue committee",
      "国际救援委员会"
    ],
    "place": [
      "dnipro",
      "第聂伯罗",
      "乌克兰",
      "ukraine"
    ],
    "url": "https://unjobs.org/vacancies/1795582947791",
    "body": "雇主、地点：国际救援委员会（IRC）；乌克兰第聂伯罗。2026年11月24日发布。招聘平台所列截止日期不一致（12月9日或12月24日），请以雇主申请页面为准，建议在较早日期前投递。\n<b>岗位职责</b>\n• 支持各项目地点安全、有效地开展人道主义服务。\n• 协助高级安全协调员落实组织风险管理要求、员工安全措施和人道主义准入工作。\n• 根据需要代理高级协调员职责。\n<b>任职要求</b>\n• 学历、经验与语言要求以招聘公告完整条款为准。\n<b>招聘公告与申请入口</b>\n[查看招聘详情](https://unjobs.org/vacancies/1795582947791)\n[IRC招聘门户](https://careers.rescue.org/)"
  },
  {
    "title": "安全联络员 · Security Focal Point — CTG",
    "category": "ngo",
    "region": "全球",
    "employerType": "国际组织／NGO",
    "deadline": "2026-12-31",
    "aliases": [
      "security focal point",
      "安全联络员"
    ],
    "employer": [
      "ctg",
      "committed to good"
    ],
    "place": [
      "worldwide",
      "全球",
      "vac-78740"
    ],
    "url": "https://unjobs.org/vacancies/1794413237172",
    "body": "雇主：Committed To Good（CTG）；职位编号VAC-78740。公告地点为全球，具体派驻地点由雇主确认。1个岗位；12月31日截止，计划2027年1月1日到岗。\n<b>岗位职责</b>\n• 在区域协调员监督下承担安全联络职责，支持项目安全管理及信息协调。\n<b>任职要求</b>\n• 岗位具体学历、工作年限及语言条件以完整职务说明为准。\n<b>招聘公告与申请入口</b>\n[查看职位公告及申请入口](https://unjobs.org/vacancies/1794413237172)"
  },
  {
    "title": "海外安保管理 · 洛阳钼业（CMOC）",
    "category": "corp",
    "region": "中资企业海外",
    "employerType": "中资企业",
    "aliases": [
      "海外安保",
      "驻外安保",
      "安全管理"
    ],
    "employer": [
      "洛阳钼业",
      "cmoc"
    ],
    "place": [
      "刚果",
      "drc",
      "congo"
    ],
    "url": "https://www.ruyuejian.com/job/0777c15e-78ea-4142-bda9-848de8342857",
    "body": "雇主、地点：洛阳钼业；刚果民主共和国。招聘平台于2026年11月28日更新，薪资面议，未列截止日期；公告是否仍接受申请以雇主回复为准。\n<b>岗位方向</b>\n• 驻外安保管理人员；驻外安保教官。\n<b>任职要求</b>\n• 管理岗位面向自主择业军转干部或逐月领取退役金人员，能接受长期驻外；有部队军政主官经历优先。\n• 教官岗位要求服役5年以上，公告对优秀人员设有例外；有班长或骨干工作经历。\n<b>招聘公告与申请入口</b>\n[查看招聘平台职位](https://www.ruyuejian.com/job/0777c15e-78ea-4142-bda9-848de8342857)"
  },
  {
    "title": "安保分管领导 · 安哥拉香港城",
    "category": "corp",
    "region": "中资企业海外",
    "employerType": "中资企业",
    "aliases": [
      "安保分管领导",
      "安保经理"
    ],
    "employer": [
      "香港城",
      "g.j.liu",
      "安哥拉香港城"
    ],
    "place": [
      "安哥拉",
      "angola",
      "罗安达"
    ],
    "url": "https://www.wpinjobs.com/jobs/jobs-show-128683-.htm",
    "body": "雇主、地点：G.J.LIU（安哥拉香港城商业项目）；安哥拉。招聘平台11月2日公布，月薪10,000–13,000元，6人，全职；公告未列截止日期。\n<b>岗位职责</b>\n• 负责商业园区日常安保管理、属地团队招募培训、排班、检查及突发事件协调。\n<b>任职要求</b>\n• 2年以上安保管理相关经验，能独立管理本地保安团队；基础葡语能力、海外安保经验优先。\n• 公告列有食宿、带薪年假及工作签证协助。\n<b>招聘公告与申请入口</b>\n[查看招聘平台职位](https://www.wpinjobs.com/jobs/jobs-show-128683-.htm)"
  }
];
updates.unshift(...[
  {
    "title": "矿区安全总监 · Director, Security, Lihir — Newmont",
    "category": "foreign",
    "specificCategory": "企业安全管理",
    "region": "亚太",
    "employerType": "外资企业",
    "aliases": [
      "矿区安全总监",
      "Director, Security, Lihir"
    ],
    "employer": [
      "Newmont"
    ],
    "place": [
      "利希尔",
      "lihir"
    ],
    "url": "https://jobs.newmont.com/us/en/job/45575/Director-Security-Lihir",
    "body": "雇主、地点：Newmont；巴布亚新几内亚利希尔岛。\n招聘公告：2026-11-17。截止日期未公布或暂未核实，以申请页面为准。\n<b>岗位职责</b>\n• 领导矿区安全职能及团队；贯彻集团安全政策和《安全与人权自愿原则》；协调矿区管理层及政府等利益相关方。\n<b>任职要求</b>\n• 具有深厚的安全风险管理及安保制度、人员、技术与物理防护项目管理经验。\n<b>招聘公告与申请入口</b>\n[查看招聘公告](https://jobs.newmont.com/us/en/job/45575/Director-Security-Lihir)"
  },
  {
    "title": "北亚及东南亚国家安全经理 · Country Security Manager — BP",
    "category": "foreign",
    "specificCategory": "企业安全管理",
    "region": "亚太",
    "employerType": "外资企业",
    "aliases": [
      "北亚及东南亚国家安全经理",
      "Country Security Manager"
    ],
    "employer": [
      "BP"
    ],
    "place": [
      "马来西亚",
      "malaysia"
    ],
    "url": "https://alion.io/job/bp-country-security-manager-north-southeast-asia",
    "body": "雇主、地点：BP；马来西亚，北亚及东南亚业务。\n招聘公告：2026-11-26招聘平台显示仍刊载。截止日期未公布或暂未核实，以申请页面为准。\n<b>岗位职责</b>\n• 向区域安全经理汇报，支持国别安全管理并为国家及现场管理层提供专业建议。\n<b>任职要求</b>\n• 能够参与国家及现场领导层会议，与高级管理人员开展安全议题沟通。\n<b>招聘公告与申请入口</b>\n[查看招聘公告](https://alion.io/job/bp-country-security-manager-north-southeast-asia)"
  },
  {
    "title": "矿业安全主管 · Security Superintendent — Asante Gold",
    "category": "foreign",
    "specificCategory": "企业安全管理",
    "region": "非洲",
    "employerType": "外资企业",
    "aliases": [
      "矿业安全主管",
      "Security Superintendent"
    ],
    "employer": [
      "Asante"
    ],
    "place": [
      "bibiani",
      "加纳",
      "ghana"
    ],
    "url": "https://jobs.com.gh/job/security-superintendent-at-asante-gold-corporation/",
    "body": "雇主、地点：Asante Gold；加纳 Bibiani 金矿。\n招聘公告：2026-11-06。截止日期未公布或暂未核实，以申请页面为准。\n<b>岗位职责</b>\n• 协助安保经理实施矿区风险管理计划及日常监督，在经理缺席时承担其职责。\n<b>任职要求</b>\n• 完整学历及工作年限见公告。\n<b>招聘公告与申请入口</b>\n[查看招聘公告](https://jobs.com.gh/job/security-superintendent-at-asante-gold-corporation/)"
  },
  {
    "title": "矿业安全主管 · Security Superintendent — FG Gold",
    "category": "foreign",
    "specificCategory": "企业安全管理",
    "region": "非洲",
    "employerType": "外资企业",
    "aliases": [
      "矿业安全主管",
      "Security Superintendent"
    ],
    "employer": [
      "FG"
    ],
    "place": [
      "baomahun",
      "塞拉利昂",
      "sierra leone"
    ],
    "url": "https://sierraleone.mimusjobs.com/job/security-superintendent/",
    "deadline": "2026-12-05",
    "body": "雇主、地点：FG Gold；塞拉利昂 Baomahun 金矿。\n招聘公告：截止2026-12-05。\n<b>岗位职责</b>\n• 开展安保风险评估、检查和审核；负责安全事件、损失及黄金管理违规调查，编制报告及绩效统计。\n<b>任职要求</b>\n• 具有金矿、矿物加工、精炼或贵金属安全管理经验。\n<b>招聘公告与申请入口</b>\n[查看招聘公告](https://sierraleone.mimusjobs.com/job/security-superintendent/)"
  },
  {
    "title": "亚太区域安全经理 · Regional Security Manager, APAC — Aon",
    "category": "foreign",
    "specificCategory": "企业安全管理",
    "region": "亚太",
    "employerType": "外资企业",
    "aliases": [
      "亚太区域安全经理",
      "Regional Security Manager, APAC"
    ],
    "employer": [
      "Aon"
    ],
    "place": [
      "新加坡",
      "singapore"
    ],
    "url": "https://jobs.aon.com/jobs/111510?lang=en-us",
    "body": "雇主、地点：Aon；新加坡。\n招聘公告：2026-11-04。截止日期未公布或暂未核实，以申请页面为准。\n<b>岗位职责</b>\n• 将集团安全战略转化为区域执行计划，监督实体安全、风险管理、应急准备及服务质量。\n<b>任职要求</b>\n• 至少10年区域或多地点企业实体安保运营经验。\n<b>招聘公告与申请入口</b>\n[查看招聘公告](https://jobs.aon.com/jobs/111510?lang=en-us)"
  },
  {
    "title": "中国园区安全经理 · Campus Security Manager, China — Google",
    "category": "foreign",
    "specificCategory": "企业安全管理",
    "region": "中国境内外企",
    "employerType": "外资企业",
    "aliases": [
      "中国园区安全经理",
      "Campus Security Manager, China"
    ],
    "employer": [
      "Google"
    ],
    "place": [
      "上海",
      "shanghai",
      "中国"
    ],
    "url": "https://www.google.com/about/careers/applications/jobs/results/126655873610064582-campus-security-manager/",
    "body": "雇主、地点：Google；中国上海。\n招聘公告：2026-11-10。截止日期未公布或暂未核实，以申请页面为准。\n<b>岗位职责</b>\n• 管理园区实体安全、服务商、安防系统、调查、风险评估和差旅安全；支持全球安全与韧性团队。\n<b>任职要求</b>\n• 英语、普通话能力；完整工作年限及学历要求见官方公告。\n<b>招聘公告与申请入口</b>\n[查看招聘公告](https://www.google.com/about/careers/applications/jobs/results/126655873610064582-campus-security-manager/)"
  },
  {
    "title": "亚洲区域安全负责人 · Regional Security Leader, Asia — Dauch",
    "category": "foreign",
    "specificCategory": "企业安全管理",
    "region": "中国境内外企",
    "employerType": "外资企业",
    "aliases": [
      "亚洲区域安全负责人",
      "Regional Security Leader, Asia"
    ],
    "employer": [
      "Dauch"
    ],
    "place": [
      "上海",
      "shanghai",
      "亚洲"
    ],
    "url": "https://careers.dauch.com/en/job/shanghai/regional-security-leader-asia/44944/101563904880",
    "body": "雇主、地点：Dauch；中国上海。\n招聘公告：2026-10-05，官网近期仍被索引。截止日期未公布或暂未核实，以申请页面为准。\n<b>岗位职责</b>\n• 管理区域实体安全、系统、调查、门禁和集团标准的落地；协调跨国工业运营风险管理。\n<b>任职要求</b>\n• 有跨国制造业或工业运营支持经验。\n<b>招聘公告与申请入口</b>\n[查看招聘公告](https://careers.dauch.com/en/job/shanghai/regional-security-leader-asia/44944/101563904880)"
  },
  {
    "title": "企业安全专员 · Specialist, Corporate Security, Associate, LCS — DBS 星展银行",
    "category": "foreign",
    "specificCategory": "企业安全管理",
    "region": "中国境内外企",
    "employerType": "外资企业",
    "aliases": [
      "企业安全专员",
      "Specialist, Corporate Security, Associate, LCS"
    ],
    "employer": [
      "DBS"
    ],
    "place": [
      "上海",
      "shanghai"
    ],
    "url": "https://jobs.opennash.com/companies/dbs/jobs/bb537155b31b3ae0d6eb/",
    "body": "雇主、地点：DBS 星展银行；中国上海。\n招聘公告：2026-11-03。截止日期未公布或暂未核实，以申请页面为准。\n<b>岗位职责</b>\n• 维护中国地区安全管理文件与法规合规，支持实体安保运营及质量改进。\n<b>任职要求</b>\n• 5年以上跨国企业安全经验，重点为银行或金融业实体安保。\n<b>招聘公告与申请入口</b>\n[查看招聘公告](https://jobs.opennash.com/companies/dbs/jobs/bb537155b31b3ae0d6eb/)"
  },
  {
    "title": "安全协调员 · Security Coordinator — Johnson & Johnson 强生",
    "category": "foreign",
    "specificCategory": "企业安全管理",
    "region": "中国境内外企",
    "employerType": "外资企业",
    "aliases": [
      "安全协调员",
      "Security Coordinator"
    ],
    "employer": [
      "Johnson"
    ],
    "place": [
      "上海",
      "shanghai"
    ],
    "url": "https://jj.wd5.myworkdayjobs.com/JJ/job/Shanghai-China/Security-Coordinator_R-108582",
    "deadline": "2026-11-30",
    "body": "雇主、地点：Johnson & Johnson 强生；中国上海。\n招聘公告：截止2026-11-30。\n<b>岗位职责</b>\n• 支持中国区全球安全总监日常事务、会议、国内外差旅安排及部门协调。\n<b>任职要求</b>\n• 具体学历、语言及经验要求见官方岗位公告。\n<b>招聘公告与申请入口</b>\n[查看招聘公告](https://jj.wd5.myworkdayjobs.com/JJ/job/Shanghai-China/Security-Coordinator_R-108582)"
  },
  {
    "title": "北中国安全与业务连续性伙伴 · Security & Business Continuity Business Partner, North China — Maersk 马士基",
    "category": "foreign",
    "specificCategory": "企业安全管理",
    "region": "中国境内外企",
    "employerType": "外资企业",
    "aliases": [
      "北中国安全与业务连续性伙伴",
      "Security & Business Continuity Business Partner, North China"
    ],
    "employer": [
      "Maersk"
    ],
    "place": [
      "北中国",
      "north china"
    ],
    "url": "https://jobs.opennash.com/companies/ap-moller-maersk/jobs/5cd3fa56f119b83ef949/",
    "body": "雇主、地点：Maersk 马士基；中国上海，覆盖北中国。\n招聘公告：2026-10-20；11月22日仍列出。截止日期未公布或暂未核实，以申请页面为准。\n<b>岗位职责</b>\n• 为北中国业务领导及运营团队提供安保、危机管理和业务连续性支持，指导属地安全资源。\n<b>任职要求</b>\n• 有安全及业务连续性管理经验；具体要求见招聘公告。\n<b>招聘公告与申请入口</b>\n[查看招聘公告](https://jobs.opennash.com/companies/ap-moller-maersk/jobs/5cd3fa56f119b83ef949/)"
  },
  {
    "title": "南中国安全与业务连续性伙伴 · Security & Business Continuity Business Partner, South China — Maersk 马士基",
    "category": "foreign",
    "specificCategory": "企业安全管理",
    "region": "中国境内外企",
    "employerType": "外资企业",
    "aliases": [
      "南中国安全与业务连续性伙伴",
      "Security & Business Continuity Business Partner, South China"
    ],
    "employer": [
      "Maersk"
    ],
    "place": [
      "南中国",
      "south china"
    ],
    "url": "https://maersk.wd3.myworkdayjobs.com/maersk_careers/job/Hong-Kong-Hong-Kong/Security---Business-Continuity--Business-Partner_R201080",
    "body": "雇主、地点：Maersk 马士基；中国香港，覆盖南中国。\n招聘公告：11月22日招聘平台仍列出。截止日期未公布或暂未核实，以申请页面为准。\n<b>岗位职责</b>\n• 支持南中国安保、危机准备及业务韧性工作，为当地安全资源提供专业指导。\n<b>任职要求</b>\n• 具有安全与业务连续性相关专业经验；详见官方公告。\n<b>招聘公告与申请入口</b>\n[查看招聘公告](https://maersk.wd3.myworkdayjobs.com/maersk_careers/job/Hong-Kong-Hong-Kong/Security---Business-Continuity--Business-Partner_R201080)"
  },
  {
    "title": "东北亚安全与业务连续性伙伴 · Security & Business Continuity Business Partner — Maersk 马士基",
    "category": "foreign",
    "specificCategory": "企业安全管理",
    "region": "亚太",
    "employerType": "外资企业",
    "aliases": [
      "东北亚安全与业务连续性伙伴",
      "Security & Business Continuity Business Partner"
    ],
    "employer": [
      "Maersk"
    ],
    "place": [
      "台湾",
      "taiwan",
      "韩国",
      "south korea"
    ],
    "url": "https://jobs.opennash.com/companies/ap-moller-maersk/jobs/77151478453c4a4b3661/",
    "body": "雇主、地点：Maersk 马士基；中国台湾、日本、韩国。\n招聘公告：2026-10-27；近期仍被索引。截止日期未公布或暂未核实，以申请页面为准。\n<b>岗位职责</b>\n• 负责上述区域的安全、危机管理及业务连续性工作，指导属地安保资源。\n<b>任职要求</b>\n• 具体经验和语言要求以完整公告为准。\n<b>招聘公告与申请入口</b>\n[查看招聘公告](https://jobs.opennash.com/companies/ap-moller-maersk/jobs/77151478453c4a4b3661/)"
  },
  {
    "title": "亚太企业安全区域经理（副总裁）· Regional Security Manager, APAC (Excluding India) — BlackRock 贝莱德",
    "category": "foreign",
    "specificCategory": "企业安全管理",
    "region": "中国境内外企",
    "employerType": "外资企业",
    "aliases": [
      "亚太企业安全区域经理（副总裁）· Regional Security Manager, APAC (Excluding India)",
      null
    ],
    "employer": [
      "BlackRock"
    ],
    "place": [
      "香港",
      "hong kong"
    ],
    "url": "https://blackrock.wd1.myworkdayjobs.com/en-US/BlackRock_Professional/job/Hong-Kong-Hong-Kong/Regional-Security-Manager--APAC---Excluding-India---Corporate-Security--Vice-President_R262313-1",
    "body": "雇主、地点：BlackRock 贝莱德；中国香港。\n招聘公告：11月4日首次记录，11月26日仍刊载。截止日期未公布或暂未核实，以申请页面为准。\n<b>岗位职责</b>\n• 负责区域实体安全运营、安全技术及项目管理，支持全球企业安全组织。\n<b>任职要求</b>\n• 完整资格及工作许可条件见雇主公告。\n<b>招聘公告与申请入口</b>\n[查看招聘公告](https://blackrock.wd1.myworkdayjobs.com/en-US/BlackRock_Professional/job/Hong-Kong-Hong-Kong/Regional-Security-Manager--APAC---Excluding-India---Corporate-Security--Vice-President_R262313-1)"
  },
  {
    "title": "亚太及中东北非实体安全经理 · Physical Security Manager, APAC/MENA — Ripple",
    "category": "foreign",
    "specificCategory": "企业安全管理",
    "region": "亚太",
    "employerType": "外资企业",
    "aliases": [
      "亚太及中东北非实体安全经理",
      "Physical Security Manager, APAC/MENA"
    ],
    "employer": [
      "Ripple"
    ],
    "place": [
      "apac",
      "mena",
      "亚太"
    ],
    "url": "https://ripple.com/careers/all-jobs/job/8245075",
    "deadline": "2026-12-03",
    "body": "雇主、地点：Ripple；亚太及中东北非；办公地点见公告。\n招聘公告：截止2026-12-03（招聘平台）。\n<b>岗位职责</b>\n• 为区域运营提供及时的实体安全支持，负责区域企业安全管理。\n<b>任职要求</b>\n• 至少5年亚太或中东北非企业实体安全岗位经验，责任逐步增加。\n<b>招聘公告与申请入口</b>\n[查看招聘公告](https://ripple.com/careers/all-jobs/job/8245075)"
  },
  {
    "title": "北德州安全经理 · Security Manager, North Texas — Texas Instruments 德州仪器",
    "category": "foreign",
    "specificCategory": "企业安全管理",
    "region": "北美",
    "employerType": "外资企业",
    "aliases": [
      "北德州安全经理",
      "Security Manager, North Texas"
    ],
    "employer": [
      "Texas"
    ],
    "place": [
      "texas",
      "德州",
      "richardson"
    ],
    "url": "https://careers.ti.com/en/sites/CX/job/25018613/",
    "body": "雇主、地点：Texas Instruments 德州仪器；美国得克萨斯州 Richardson。\n招聘公告：2026-10-12；近期招聘公告仍被索引。截止日期未公布或暂未核实，以申请页面为准。\n<b>岗位职责</b>\n• 领导实体安全组织的行政监督与运营工作，支持复杂工业设施安保。\n<b>任职要求</b>\n• 有制造、数据中心、物流、研发或企业园区等复杂运营环境经验。\n<b>招聘公告与申请入口</b>\n[查看招聘公告](https://careers.ti.com/en/sites/CX/job/25018613/)"
  },
  {
    "title": "数据中心实体安全经理 · Physical Security Manager, ZRH Cluster — Amazon AWS",
    "category": "foreign",
    "specificCategory": "企业安全管理",
    "region": "欧洲",
    "employerType": "外资企业",
    "aliases": [
      "数据中心实体安全经理",
      "Physical Security Manager, ZRH Cluster"
    ],
    "employer": [
      "Amazon"
    ],
    "place": [
      "zurich",
      "苏黎世",
      "zrh"
    ],
    "url": "https://www.amazon.jobs/en/jobs/10507872/physical-security-manager-data-center-security-zrh-cluster",
    "body": "雇主、地点：Amazon AWS；瑞士苏黎世。\n招聘公告：近期官方招聘页面仍被索引。截止日期未公布或暂未核实，以申请页面为准。\n<b>岗位职责</b>\n• 负责苏黎世数据中心群的实体安全运营。\n<b>任职要求</b>\n• 完整资历及当地工作许可条件见官方职位公告。\n<b>招聘公告与申请入口</b>\n[查看招聘公告](https://www.amazon.jobs/en/jobs/10507872/physical-security-manager-data-center-security-zrh-cluster)"
  },
  {
    "title": "区域安全及风险咨询经理 · Security Risk & Consulting Manager — International SOS",
    "category": "foreign",
    "specificCategory": "企业安全管理",
    "region": "亚太",
    "employerType": "外资企业",
    "aliases": [
      "区域安全及风险咨询经理",
      "Security Risk & Consulting Manager"
    ],
    "employer": [
      "International"
    ],
    "place": [
      "菲律宾",
      "philippines"
    ],
    "url": "https://careers.internationalsos.com/job/Security-Risk-%26-Consulting-Manager/1417361200/",
    "body": "雇主、地点：International SOS；菲律宾。\n招聘公告：2026-11-04。截止日期未公布或暂未核实，以申请页面为准。\n<b>岗位职责</b>\n• 担任客户安全专业顾问，提供安全风险管理和咨询服务。\n<b>任职要求</b>\n• 安全管理、国际关系、执法、灾害管理、政治学或相关专业本科，或同等工作经验。\n<b>招聘公告与申请入口</b>\n[查看招聘公告](https://careers.internationalsos.com/job/Security-Risk-%26-Consulting-Manager/1417361200/)"
  },
  {
    "title": "高级安全援助经理 · Senior Security Manager, Assistance — International SOS",
    "category": "foreign",
    "specificCategory": "企业安全管理",
    "region": "中东",
    "employerType": "外资企业",
    "aliases": [
      "高级安全援助经理",
      "Senior Security Manager, Assistance"
    ],
    "employer": [
      "International"
    ],
    "place": [
      "迪拜",
      "dubai"
    ],
    "url": "https://careers.internationalsos.com/job/Dubai-Senior-Security-Manager%2C-Assistance/1452517400/",
    "body": "雇主、地点：International SOS；阿联酋迪拜。\n招聘公告：2026-11-20。截止日期未公布或暂未核实，以申请页面为准。\n<b>岗位职责</b>\n• 领导区域安全援助团队，提升服务质量；参与客户风险评估、差旅安全项目及定制解决方案。\n<b>任职要求</b>\n• 完整管理经验及资格见雇主公告。\n<b>招聘公告与申请入口</b>\n[查看招聘公告](https://careers.internationalsos.com/job/Dubai-Senior-Security-Manager%2C-Assistance/1452517400/)"
  },
  {
    "title": "高级安全援助经理（日本）· Senior Security Manager, Assistance, Japan — International SOS",
    "category": "foreign",
    "specificCategory": "企业安全管理",
    "region": "亚太",
    "employerType": "外资企业",
    "aliases": [
      "高级安全援助经理（日本）· Senior Security Manager, Assistance, Japan",
      null
    ],
    "employer": [
      "International"
    ],
    "place": [
      "日本",
      "japan",
      "tokyo"
    ],
    "url": "https://careers.internationalsos.com/job/Tokyo-Senior-Security-Manager%2C-Assistance%2C-Japan-107-0052/1368195300/",
    "body": "雇主、地点：International SOS；日本东京。\n招聘公告：2026-11-14。截止日期未公布或暂未核实，以申请页面为准。\n<b>岗位职责</b>\n• 负责日本安全援助管理工作；具体职务范围见雇主公告。\n<b>任职要求</b>\n• 完整学历、语言、资历见公告。\n<b>招聘公告与申请入口</b>\n[查看招聘公告](https://careers.internationalsos.com/job/Tokyo-Senior-Security-Manager%2C-Assistance%2C-Japan-107-0052/1368195300/)"
  },
  {
    "title": "安全援助经理 · Security Manager, Assistance — International SOS",
    "category": "foreign",
    "specificCategory": "企业安全管理",
    "region": "欧洲",
    "employerType": "外资企业",
    "aliases": [
      "安全援助经理",
      "Security Manager, Assistance"
    ],
    "employer": [
      "International"
    ],
    "place": [
      "伦敦",
      "london"
    ],
    "url": "https://careers.internationalsos.com/job/London-Security-Manager-Assistance-W4-5YE/1449034800/",
    "body": "雇主、地点：International SOS；英国伦敦。\n招聘公告：2026-11-09。截止日期未公布或暂未核实，以申请页面为准。\n<b>岗位职责</b>\n• 管理客户安全援助案件，提供指导和监督，参与风险管理培训及运营流程改进。\n<b>任职要求</b>\n• 完整资历见官方岗位公告。\n<b>招聘公告与申请入口</b>\n[查看招聘公告](https://careers.internationalsos.com/job/London-Security-Manager-Assistance-W4-5YE/1449034800/)"
  },
  {
    "title": "航空与海事安全经理 · Security Manager, Aviation & Maritime — International SOS",
    "category": "foreign",
    "specificCategory": "海事安保",
    "region": "北美",
    "employerType": "外资企业",
    "aliases": [
      "航空与海事安全经理",
      "Security Manager, Aviation & Maritime"
    ],
    "employer": [
      "International"
    ],
    "place": [
      "phoenix",
      "凤凰城"
    ],
    "url": "https://careers.internationalsos.com/job/Phoenix-Security-Manager%2C-Aviation-%26-Maritime-AZ-85016/1444733300/",
    "body": "雇主、地点：International SOS；美国凤凰城。\n招聘公告：2026-11-26。截止日期未公布或暂未核实，以申请页面为准。\n<b>岗位职责</b>\n• 协同全球威胁监测团队及区域运营管理人员开展航空和海事安全服务。\n<b>任职要求</b>\n• 通常至少8年航空安全、航空运营、情报、风险管理、危机管理或相关安全经验。\n<b>招聘公告与申请入口</b>\n[查看招聘公告](https://careers.internationalsos.com/job/Phoenix-Security-Manager%2C-Aviation-%26-Maritime-AZ-85016/1444733300/)"
  },
  {
    "title": "全球安全运营中心经理 · Global Security Operations Centre Manager — International SOS",
    "category": "foreign",
    "specificCategory": "企业安全管理",
    "region": "中东",
    "employerType": "外资企业",
    "aliases": [
      "全球安全运营中心经理",
      "Global Security Operations Centre Manager"
    ],
    "employer": [
      "International"
    ],
    "place": [
      "多哈",
      "doha"
    ],
    "url": "https://careers.internationalsos.com/job/Doha-Global-Security-Operations-Centre-Manager/1452491600/",
    "body": "雇主、地点：International SOS；卡塔尔多哈。\n招聘公告：2026-11-20。截止日期未公布或暂未核实，以申请页面为准。\n<b>岗位职责</b>\n• 负责全球安全运营中心管理。详细运营职责见雇主完整公告。\n<b>任职要求</b>\n• 完整资格见官方岗位公告。\n<b>招聘公告与申请入口</b>\n[查看招聘公告](https://careers.internationalsos.com/job/Doha-Global-Security-Operations-Centre-Manager/1452491600/)"
  },
  {
    "title": "亚洲安全援助总监 · Security Director, Assistance, Asia — International SOS",
    "category": "foreign",
    "specificCategory": "企业安全管理",
    "region": "亚太",
    "employerType": "外资企业",
    "aliases": [
      "亚洲安全援助总监",
      "Security Director, Assistance, Asia"
    ],
    "employer": [
      "International"
    ],
    "place": [
      "asia",
      "亚洲"
    ],
    "url": "https://careers.internationalsos.com/job/Security-Director-Assistance%2C-Asia-486018/1434718300/",
    "body": "雇主、地点：International SOS；亚洲区域；具体办公地点见公告。\n招聘公告：2026-11-26。截止日期未公布或暂未核实，以申请页面为准。\n<b>岗位职责</b>\n• 统筹亚洲区域安全援助能力及服务体系发展，负责区域高级管理。\n<b>任职要求</b>\n• 完整管理资历与工作地点见官方公告。\n<b>招聘公告与申请入口</b>\n[查看招聘公告](https://careers.internationalsos.com/job/Security-Director-Assistance%2C-Asia-486018/1434718300/)"
  },
  {
    "title": "美洲首席安全分析师 · Chief Security Analyst, West — International SOS",
    "category": "foreign",
    "specificCategory": "情报与调查",
    "region": "北美",
    "employerType": "外资企业",
    "aliases": [
      "美洲首席安全分析师",
      "Chief Security Analyst, West"
    ],
    "employer": [
      "International"
    ],
    "place": [
      "blue bell",
      "美洲",
      "americas"
    ],
    "url": "https://careers.internationalsos.com/job/Blue-Bell-Chief-Security-Analyst%2C-West-PA/1444373000/",
    "body": "雇主、地点：International SOS；美国 Blue Bell，覆盖美洲。\n招聘公告：2026-11-25。截止日期未公布或暂未核实，以申请页面为准。\n<b>岗位职责</b>\n• 领导美洲安全信息分析职能，协调危机团队与高管，提供可用于决策的风险分析。\n<b>任职要求</b>\n• 具备地缘政治风险、威胁分析和战略咨询领导能力；具体学历及年限见公告。\n<b>招聘公告与申请入口</b>\n[查看招聘公告](https://careers.internationalsos.com/job/Blue-Bell-Chief-Security-Analyst%2C-West-PA/1444373000/)"
  },
  {
    "title": "安全情报与分析总监 · Security Director I&A — International SOS",
    "category": "foreign",
    "specificCategory": "情报与调查",
    "region": "北美",
    "employerType": "外资企业",
    "aliases": [
      "安全情报与分析总监",
      "Security Director I&A"
    ],
    "employer": [
      "International"
    ],
    "place": [
      "blue bell",
      "美洲",
      "americas"
    ],
    "url": "https://careers.internationalsos.com/job/Blue-Bell-Security-Director-I%26A-PA/1444153100/",
    "body": "雇主、地点：International SOS；美国 Blue Bell，覆盖美洲。\n招聘公告：2026-11-25。截止日期未公布或暂未核实，以申请页面为准。\n<b>岗位职责</b>\n• 负责美洲情报业务及分析质量管理，支持危机管理及客户安全信息服务。\n<b>任职要求</b>\n• 安全情报、国际关系、政治学、安全研究等相关硕士或同等专业培训。\n<b>招聘公告与申请入口</b>\n[查看招聘公告](https://careers.internationalsos.com/job/Blue-Bell-Security-Director-I%26A-PA/1444153100/)"
  },
  {
    "title": "情报分析师 · Intelligence Analyst（媒体客户） — Control Risks",
    "category": "foreign",
    "specificCategory": "情报与调查",
    "region": "亚太",
    "employerType": "外资企业",
    "aliases": [
      "情报分析师",
      "Intelligence Analyst（媒体客户）"
    ],
    "employer": [
      "Control"
    ],
    "place": [
      "新加坡",
      "singapore"
    ],
    "url": "https://apply.workable.com/control-risks-6/j/DC8A8CDAF4",
    "body": "雇主、地点：Control Risks；新加坡。\n招聘公告：近期官网仍列出；12个月合同。截止日期未公布或暂未核实，以申请页面为准。\n<b>岗位职责</b>\n• 支持大型媒体客户的风险及情报分析，对新兴风险及危机提供研判。\n<b>任职要求</b>\n• 具备相关专业分析能力，详细资历见岗位公告。\n<b>招聘公告与申请入口</b>\n[查看招聘公告](https://apply.workable.com/control-risks-6/j/DC8A8CDAF4)"
  },
  {
    "title": "情报分析师 · Intelligence Analyst（科技客户） — Control Risks",
    "category": "foreign",
    "specificCategory": "情报与调查",
    "region": "亚太",
    "employerType": "外资企业",
    "aliases": [
      "情报分析师",
      "Intelligence Analyst（科技客户）"
    ],
    "employer": [
      "Control"
    ],
    "place": [
      "新加坡",
      "singapore"
    ],
    "url": "https://apply.workable.com/control-risks-6/j/017E0F6A15",
    "body": "雇主、地点：Control Risks；新加坡。\n招聘公告：近期官网仍列出。截止日期未公布或暂未核实，以申请页面为准。\n<b>岗位职责</b>\n• 支持全球科技客户的威胁分析和公开来源情报工作。\n<b>任职要求</b>\n• 3—5年情报、OSINT、差旅安全、威胁管理、安全分析或相关经验。\n<b>招聘公告与申请入口</b>\n[查看招聘公告](https://apply.workable.com/control-risks-6/j/017E0F6A15)"
  },
  {
    "title": "全球安全运营中心现场经理 · GSOC Site Manager — G4S",
    "category": "foreign",
    "specificCategory": "企业安全管理",
    "region": "欧洲",
    "employerType": "外资企业",
    "aliases": [
      "全球安全运营中心现场经理",
      "GSOC Site Manager"
    ],
    "employer": [
      "G4S"
    ],
    "place": [
      "都柏林",
      "dublin"
    ],
    "url": "https://careers.g4s.com/ja/%E3%82%B8%E3%83%A7%E3%83%96/%E3%82%BF%E3%83%95%E3%83%AA%E3%83%B3/gsoc-site-manager/3219/47291857728",
    "body": "雇主、地点：G4S；爱尔兰都柏林。\n招聘公告：2026-11-25。截止日期未公布或暂未核实，以申请页面为准。\n<b>岗位职责</b>\n• 负责全球安全运营中心现场管理，具体职责见雇主岗位公告。\n<b>任职要求</b>\n• 完整人员管理及经验要求见官方公告。\n<b>招聘公告与申请入口</b>\n[查看招聘公告](https://careers.g4s.com/ja/%E3%82%B8%E3%83%A7%E3%83%96/%E3%82%BF%E3%83%95%E3%83%AA%E3%83%B3/gsoc-site-manager/3219/47291857728)"
  },
  {
    "title": "总经理 · General Manager — G4S",
    "category": "foreign",
    "specificCategory": "企业安全管理",
    "region": "非洲",
    "employerType": "外资企业",
    "aliases": [
      "总经理",
      "General Manager"
    ],
    "employer": [
      "G4S"
    ],
    "place": [
      "freetown",
      "弗里敦"
    ],
    "url": "https://careers.g4s.com/da/job/freetown/general-manager/3583/47200351744",
    "body": "雇主、地点：G4S；塞拉利昂弗里敦。\n招聘公告：2026-11-24。截止日期未公布或暂未核实，以申请页面为准。\n<b>岗位职责</b>\n• 领导本地安保服务业务并与区域管理团队协作。\n<b>任职要求</b>\n• 具有安保管理及业务领导经验，具体资格见招聘公告。\n<b>招聘公告与申请入口</b>\n[查看招聘公告](https://careers.g4s.com/da/job/freetown/general-manager/3583/47200351744)"
  },
  {
    "title": "海外损失预防与安全经理 · Loss Prevention & Security Manager-US — 京东 JD",
    "category": "foreign",
    "specificCategory": "企业安全管理",
    "region": "中资企业海外",
    "employerType": "中资企业",
    "aliases": [
      "海外损失预防与安全经理",
      "Loss Prevention & Security Manager-US"
    ],
    "employer": [
      "京东"
    ],
    "place": [
      "美国",
      "us"
    ],
    "url": "https://jd.wd103.myworkdayjobs.com/en-US/Careers_at_JD/job/Loss-Prevention---Security-Manager-US_JR101561",
    "body": "雇主、地点：京东 JD；美国。\n招聘公告：近期官方公告仍被索引。截止日期未公布或暂未核实，以申请页面为准。\n<b>岗位职责</b>\n• 依据当地法规推动海外安全管理标准化，覆盖损失预防、设施安全及访客管理等领域。\n<b>任职要求</b>\n• 完整学历、工作年限及工作许可条件见官方公告。\n<b>招聘公告与申请入口</b>\n[查看招聘公告](https://jd.wd103.myworkdayjobs.com/en-US/Careers_at_JD/job/Loss-Prevention---Security-Manager-US_JR101561)"
  },
  {
    "title": "亚太区域安全经理 · Regional Security Manager, India — International SOS",
    "category": "foreign",
    "specificCategory": "企业安全管理",
    "region": "亚太",
    "employerType": "外资企业",
    "aliases": [
      "亚太区域安全经理",
      "Regional Security Manager, India"
    ],
    "employer": [
      "International"
    ],
    "place": [
      "印度",
      "india",
      "delhi"
    ],
    "url": "https://careers.internationalsos.com/job/New-Delhi-Regional-Security-Manager%2C-India-110076/1438545200/",
    "body": "雇主、地点：International SOS；印度新德里。\n招聘公告：2026-11-07。截止日期未公布或暂未核实，以申请页面为准。\n<b>岗位职责</b>\n• 支持印度区域安全业务、客户服务及专业风险管理行业交流。\n<b>任职要求</b>\n• 完整资历及经验要求见官方公告。\n<b>招聘公告与申请入口</b>\n[查看招聘公告](https://careers.internationalsos.com/job/New-Delhi-Regional-Security-Manager%2C-India-110076/1438545200/)"
  },
  {
    "title": "能源安全与韧性经理 · Security, Cyber & Resilience Manager — Equinor",
    "category": "foreign",
    "specificCategory": "企业安全管理",
    "region": "欧洲",
    "employerType": "外资企业",
    "aliases": [
      "能源安全与韧性经理",
      "Security, Cyber & Resilience Manager"
    ],
    "employer": [
      "Equinor"
    ],
    "place": [
      "波兰",
      "poland"
    ],
    "url": "https://jobs.opennash.com/companies/equinor/jobs/d4aeb21390728b4bd66e/",
    "body": "雇主、地点：Equinor；波兰华沙或格但斯克。\n招聘公告：2026-10-30；11月19日仍有招聘记录。截止日期未公布或暂未核实，以申请页面为准。\n<b>岗位职责</b>\n• 协调波兰海上风电项目的实体安全、网络安全及业务韧性，推动关键基础设施保护和运营交接。\n<b>任职要求</b>\n• 海上风电、海上运营、油气或大型能源基础设施经验优先。\n<b>招聘公告与申请入口</b>\n[查看招聘公告](https://jobs.opennash.com/companies/equinor/jobs/d4aeb21390728b4bd66e/)"
  }
]);
const root=['.','src','src/src'].find(p=>fs.existsSync(path.join(p,'jobs.json'))&&fs.existsSync(path.join(p,'index.html')));
if(!root)throw Error('Original careers source missing');
const file=path.join(root,'jobs.json'),old=JSON.parse(fs.readFileSync(file,'utf8'));
if(!Array.isArray(old)||old.length<205)throw Error('Original records missing');
const norm=s=>String(s||'').toLowerCase().normalize('NFKC').replace(/\s+/g,' ');
const contains=(s,words)=>words.some(w=>s.includes(norm(w)));
const cats=[...new Set(old.map(j=>j.category))],regions=[...new Set(old.map(j=>j.region).filter(Boolean))],types=[...new Set(old.map(j=>j.employerType).filter(Boolean))];
const choose=(arr,regex,fallback)=>arr.find(v=>regex.test(v))||fallback;
let id=Math.max(...old.map(j=>Number(j.id)||0)), added=0,updated=0;
const fresh=[],used=new Set();
for(const j of updates){
 const matches=old.filter(o=>!used.has(o.id)&&(norm(o.body).includes(norm(j.url))||(contains(norm(o.title),j.aliases)&&contains(norm(o.title+' '+o.body),j.employer)&&contains(norm(o.title+' '+o.body),j.place))));
 const prior=matches[0],category=j.specificCategory|| (j.category==='corp'?choose(cats,/企业安全管理/,'企业安全管理'):choose(cats,/联合国与国际机构|国际组织|人道|NGO/i,'联合国与国际机构'));
 const region=prior?.region|| (j.category==='foreign'?j.region:j.category==='corp'?choose(regions,/中资企业海外/,'中资企业海外'):choose(regions,/国际组织|国际机构|海外国际/,'国际组织／海外'));
 const employerType=prior?.employerType||(j.category==='foreign'?j.employerType:j.category==='corp'?choose(types,/中资企业|民营|股份制/,'中资企业'):choose(types,/国际组织|NGO|人道/i,'国际组织／NGO'));
 const row={...prior,id:prior?.id??++id,title:j.title,category,region,employerType,body:j.body,closed:false,...(j.deadline?{closingDate:j.deadline}:{}),updatedDate:'2026-11-30'};
 fresh.push(row);if(prior){used.add(prior.id);updated++}else added++;
}
const merged=[...fresh,...old.filter(j=>!used.has(j.id))];
if(merged.length!==old.length+added||new Set(merged.map(j=>j.id)).size!==merged.length)throw Error('Merge invariant failed');
for(const j of merged){if(j.closingDate&&j.closingDate<'2026-11-30')j.closed=true;}
fs.writeFileSync(file,JSON.stringify(merged,null,2)+'\n');
const html=path.join(root,'index.html');let page=fs.readFileSync(html,'utf8');page=page.replace(/\d+ 条职位信息 · \d+ 个专业方向/,merged.length+' 条职位信息 · '+new Set(merged.map(j=>j.category)).size+' 个专业方向');fs.writeFileSync(html,page);
fs.mkdirSync('dist',{recursive:true});for(const f of ['app.js','index.html','jobs.json','style.css'])fs.copyFileSync(path.join(root,f),path.join('dist',f));
console.log('RAVEN_CAREERS_MERGE '+JSON.stringify({previous:old.length,added,updated,total:merged.length,categories:[...new Set(merged.map(j=>j.category))]}));
