// Apply only the 16 previously prepared detailed career descriptions to the imported site.
// Do not rerun the old 39-row merge against the current archive.
import { readFileSync, writeFileSync } from 'node:fs';
const changes=[
  {
    "url": "https://jobs.newmont.com/us/en/job/45575/Director-Security-Lihir",
    "title": "矿区安全总监 · Director, Security, Lihir — Newmont",
    "body": "雇主、地点：Newmont；巴布亚新几内亚利希尔岛。\n招聘公告：2026-11-17。截止日期未公布或暂未核实，以申请页面为准。\n<b>岗位职责</b>\n• 制定并实施利希尔矿区安保战略、计划和管理程序，与集团及区域安全标准、VPSHR保持一致。\n• 组织矿区安保风险评估，将风险转化为有责任人和实施时限的改进计划；主持内部与外部安全事件调查。\n• 监督生产关键环节、危险品管理及高管出行的安全安排；负责门禁、视频监控及安保信息系统的建设和运行质量。\n• 领导矿区安保团队，开展岗位能力建设、绩效管理、应急计划和演练；与矿区高管、警察、政府及监管机构协调。\n<b>任职要求</b>\n• 安全管理、应急管理、刑事司法、军事管理相关本科或同等专业资历。\n• 具有高风险或大型复杂运营环境的高级安保领导经验，能够管理团队、调查及风险评估。\n• 具备人防、物防、技防管理知识；熟悉CCTV、Milestone、门禁、风险评估工具及Office。\n• 具备偏远地区、多元文化员工管理经历，英语沟通流利，能够独立规划和向高层汇报。\n<b>工作安排及其他条件</b>\n• 汇报集团全球安保负责人，与AAP区域安全总监协作；矿区高管团队成员。\n• 两年固定期限；驻地5:2、每日10小时，或视情况21:21 FIFO轮休。申请截止2026-12-01。\n<b>招聘公告与申请入口</b>\n[查看招聘公告](https://jobs.newmont.com/us/en/job/45575/Director-Security-Lihir)",
    "closingDate": "2026-12-01"
  },
  {
    "url": "https://www.google.com/about/careers/applications/jobs/results/126655873610064582-campus-security-manager/",
    "title": "中国园区安全经理 · Campus Security Manager, China — Google",
    "body": "雇主、地点：Google；中国上海。\n招聘公告：2026-11-10。截止日期未公布或暂未核实，以申请页面为准。\n<b>岗位职责</b>\n• 管理园区安保人员及外包服务团队，组织日常运营、活动支持与应急响应。\n• 协调门禁、CCTV、现场安保勘查、风险及威胁评估，确保园区服务交付。\n• 协调内部调查、人员保护、差旅安全及EHS相关工作，与中国和亚太利益相关方协作。\n<b>任职要求</b>\n• 本科或同等实践经历。\n• 至少8年安保运营管理经验。\n• 具有团队及供应商管理经历。\n• 英语和普通话流利，能够支持中国及亚太业务。\n<b>优先条件</b>\n• 有刑事、HR及安全事件调查经验，能够与属地执法及应急服务部门协调。\n• 熟悉CCTV、门禁及事件管理系统；熟练使用沟通、办公及演示软件。\n<b>招聘公告与申请入口</b>\n[查看招聘公告](https://www.google.com/about/careers/applications/jobs/results/126655873610064582-campus-security-manager/)"
  },
  {
    "url": "https://jobs.aon.com/jobs/111510?lang=en-us",
    "title": "亚太区域安全经理 · Regional Security Manager, APAC — Aon",
    "body": "雇主、地点：Aon；新加坡。\n招聘公告：2026-11-04。截止日期未公布或暂未核实，以申请页面为准。\n<b>岗位职责</b>\n• 将全球实体安全战略转化为亚太区域执行工作，监督风险控制、应急准备和安保服务质量。\n• 主持区域实体安全风险评估（PSRA），组织各地点应急响应计划（ERP）的编制和定期复审。\n• 管理直属员工及第三方服务资源，推动区域各地点符合集团政策、标准及属地法规。\n• 持续改善区域安全运营成熟度、员工安全意识及业务韧性。\n<b>任职要求</b>\n• 至少10年区域或多地点实体安全运营经验（沿用已收录公告条件）。\n• 具备团队管理能力，包括直属员工及第三方人员。\n• 能在区域范围推动集团安全标准落地并协调跨职能业务。\n<b>工作安排及其他条件</b>\n• 具体证书及学历条件以完整雇主公告为准。\n<b>招聘公告与申请入口</b>\n[查看招聘公告](https://jobs.aon.com/jobs/111510?lang=en-us)"
  },
  {
    "url": "https://careers.dauch.com/en/job/shanghai/regional-security-leader-asia/44944/101563904880",
    "title": "亚洲区域安全负责人 · Regional Security Leader, Asia — Dauch",
    "body": "雇主、地点：Dauch；中国上海。\n招聘公告：2026-10-05，官网近期仍被索引。截止日期未公布或暂未核实，以申请页面为准。\n<b>岗位职责</b>\n• 负责亚洲区域各运营地点的实体安全职能，包括门禁、安防系统、调查及实体安全项目。\n• 贯彻集团以风险为基础的全球安全战略，识别和评估可能影响人员、资产、设施、运营及声誉的威胁。\n• 与全球及区域管理层协作，监督集团安全标准的落实，持续关注地缘政治及安全环境变化。\n<b>任职要求</b>\n• 具有区域企业安保领导经验，能统筹多地点安全业务。\n• 具备安全风险管理、实体安全系统、调查及跨部门沟通能力。\n<b>工作安排及其他条件</b>\n• 当前可核实的招聘正文未完整返回学历、年限与证书条款，详见申请页面。\n<b>招聘公告与申请入口</b>\n[查看招聘公告](https://careers.dauch.com/en/job/shanghai/regional-security-leader-asia/44944/101563904880)"
  },
  {
    "url": "https://careers.internationalsos.com/job/Dubai-Senior-Security-Manager%2C-Assistance/1452517400/",
    "title": "高级安全援助经理 · Senior Security Manager, Assistance — International SOS",
    "body": "雇主、地点：International SOS；阿联酋迪拜。\n招聘公告：2026-11-20。截止日期未公布或暂未核实，以申请页面为准。\n<b>岗位职责</b>\n• 领导迪拜区域安全援助团队，服务范围包括黎凡特、伊朗及东部和南部非洲。\n• 负责安全经理、专员的培养、绩效、继任安排和人员配置，监督区域案例处理质量。\n• 承担复杂安全案件的高级升级协调，审查风险建议，维护应急准备、危机支持及安全服务商网络。\n• 协同医疗、运营、差旅、航空及情报团队；提供风险评估、客户简报、培训及咨询，参与投标和客户关系维护。\n<b>任职要求</b>\n• 至少8年安全运营与计划经验，具有挑战性环境部署经历；中东地区经验更符合岗位背景。\n• 有安全团队管理（含远程团队）和安全援助业务计划经验，具备区域形势分析、风险评估及决策建议能力。\n• 安全研究、冲突研究、国际政治、国际关系相关本科或同等专业经历；英语书面及口语优秀，熟练Office。\n<b>优先条件</b>\n• 危机管理、应急响应、咨询培训、客户演讲、商业拓展及质量管理经验。\n• 阿拉伯语、法语或其他欧洲语言；相关安全或风险管理专业机构资质或会员资格。\n<b>招聘公告与申请入口</b>\n[查看招聘公告](https://careers.internationalsos.com/job/Dubai-Senior-Security-Manager%2C-Assistance/1452517400/)"
  },
  {
    "url": "https://careers.internationalsos.com/job/Blue-Bell-Chief-Security-Analyst%2C-West-PA/1444373000/",
    "title": "美洲首席安全分析师 · Chief Security Analyst, West — International SOS",
    "body": "雇主、地点：International SOS；美国 Blue Bell，覆盖美洲。\n招聘公告：2026-11-25。截止日期未公布或暂未核实，以申请页面为准。\n<b>岗位职责</b>\n• 领导覆盖北美及南美的安全信息与分析业务，组织对区域威胁及地缘政治变化的研判。\n• 为客户及高级决策者提供风险分析，协同跨职能危机管理及安全服务团队。\n• 负责分析质量、风险管理和区域情报能力发展。\n<b>任职要求</b>\n• 安全情报、国际关系、政治学、安全研究相关硕士或同等资历。\n• 具备威胁研判、风险及质量管理知识，能领导专业分析团队。\n• 英语流利。\n<b>优先条件</b>\n• 西班牙语高度优先；葡萄牙语及法语能力同样受到重视。\n<b>招聘公告与申请入口</b>\n[查看招聘公告](https://careers.internationalsos.com/job/Blue-Bell-Chief-Security-Analyst%2C-West-PA/1444373000/)"
  },
  {
    "url": "https://ripple.com/careers/all-jobs/job/8245075",
    "title": "亚太及中东北非实体安全经理 · Physical Security Manager, APAC/MENA — Ripple",
    "body": "雇主、地点：Ripple；亚太及中东北非；办公地点见公告。\n招聘公告：截止2026-12-03（招聘平台）。\n<b>岗位职责</b>\n• 担任中东及亚太区域安全事务联系人，向区域管理层、HR、法务及办公场所团队提供专业意见。\n• 建立区域安全管理体系，统筹办公场所安全标准、差旅风险、事件响应及第三方安保服务质量。\n• 负责属地合规、审核准备和集团标准执行；支持新办公室建设、安防系统上线及项目进度报告。\n• 与属地主管部门、行业同业及服务商建立工作联系，支持企业进入新市场的安全准备。\n<b>任职要求</b>\n• 至少5年中东或亚太企业实体安全经验，且职责逐步扩大。\n• 具备区域政府、执法、行业及服务商联络资源；有事件处置、差旅风险及供应商管理经历。\n• 能够独立建立区域职能、跨时区协作、处理敏感信息，并向集团安全管理层及时报告。\n<b>工作安排及其他条件</b>\n• 向集团企业安全负责人汇报。\n<b>招聘公告与申请入口</b>\n[查看招聘公告](https://ripple.com/careers/all-jobs/job/8245075)"
  },
  {
    "url": "https://careers.ti.com/en/sites/CX/job/25018613/",
    "title": "北德州安全经理 · Security Manager, North Texas — Texas Instruments 德州仪器",
    "body": "雇主、地点：Texas Instruments 德州仪器；美国得克萨斯州 Richardson。\n招聘公告：2026-10-12；近期招聘公告仍被索引。截止日期未公布或暂未核实，以申请页面为准。\n<b>岗位职责</b>\n• 领导日常实体安全运营及安保团队，管理门禁、监控、报警、访客及钥匙管理。\n• 监督外包保安服务及供应商的人员、培训、服务质量、合同指标、预算和费用核验。\n• 编制SOP及岗位指令，开展风险评估和事件调查，协调应急及业务连续性工作。\n• 负责安防技术项目的范围、预算、进度、验收及运营交接；参与新建和改建项目的安防设计审查。\n• 追踪事件、系统可用性和服务绩效指标，向管理层提供报告并保持审核准备。\n<b>任职要求</b>\n• 本科或以4年相关经验替代学历；至少2年外包保安及第三方供应商管理经历。\n• 具有安防项目交付、事件调查、响应协调以及编制SOP和升级程序的经验。\n• 愿意根据业务需要在夜间、周末和节假日响应；该岗位不提供美国工作签证担保。\n<b>优先条件</b>\n• 刑事司法、国土安全、情报、风险或管理相关学历；CPP、PSP、PMP等认证。\n• 大型制造、数据中心、物流或研发园区工作经历；熟悉SOW、SLA、KPI、预算和绩效审核。\n<b>招聘公告与申请入口</b>\n[查看招聘公告](https://careers.ti.com/en/sites/CX/job/25018613/)\n[岗位完整条款备查](https://joblookup.com/us/job/security-manager-north-texas-job-in-dallas-tx?uq=016ada3958)"
  },
  {
    "url": "https://www.amazon.jobs/en/jobs/10507872/physical-security-manager-data-center-security-zrh-cluster",
    "title": "数据中心实体安全经理 · Physical Security Manager, ZRH Cluster — Amazon AWS",
    "body": "雇主、地点：Amazon AWS；瑞士苏黎世。\n招聘公告：近期官方招聘页面仍被索引。截止日期未公布或暂未核实，以申请页面为准。\n<b>岗位职责</b>\n• 负责苏黎世数据中心群的实体安全运营，参与集群层面的安保项目、战略规划与实体安保标准改进。\n• 运用门禁、CCTV和入侵探测等系统支持设施安全管理，向高级管理层沟通安全事项。\n<b>任职要求</b>\n• 具备实体安全运营或军警、关键基础设施保护等同等经验。\n• 熟悉门禁、CCTV、入侵探测等实体安全技术。\n• 能清晰汇报安全问题，并向高级管理层开展专业沟通。\n<b>工作安排及其他条件</b>\n• 发展方向包括高级安全经理及集群层面项目管理。\n<b>招聘公告与申请入口</b>\n[查看招聘公告](https://www.amazon.jobs/en/jobs/10507872/physical-security-manager-data-center-security-zrh-cluster)"
  },
  {
    "url": "https://careers.internationalsos.com/job/Phoenix-Security-Manager%2C-Aviation-%26-Maritime-AZ-85016/1444733300/",
    "title": "航空与海事安全经理 · Security Manager, Aviation & Maritime — International SOS",
    "body": "雇主、地点：International SOS；美国凤凰城。\n招聘公告：2026-11-26。截止日期未公布或暂未核实，以申请页面为准。\n<b>岗位职责</b>\n• 承担凤凰城航空及海事安全业务与迪拜全球航空海事安全运营经理之间的专业协调。\n• 协同全球威胁监测及区域运营人员，支持航空与海事客户安全服务及事件协调。\n• 负责相关全天候运营团队的人员管理及专业工作交付。\n<b>任职要求</b>\n• 通常至少8年航空安全、航空运营、情报、风险、危机管理、企业安全或军警等相关经历。\n• 航空、安全研究、情报、国际关系、应急管理或商业相关本科，或同等专业经历。\n• 具备24小时运营团队管理经验，英语流利；拥有美国合法工作资格、有效护照，可接受约10%出差。\n<b>招聘公告与申请入口</b>\n[查看招聘公告](https://careers.internationalsos.com/job/Phoenix-Security-Manager%2C-Aviation-%26-Maritime-AZ-85016/1444733300/)\n[岗位完整条款备查](https://jobs.weekday.works/international-sos-security-manager%2C-aviation-%26-maritime-3m1v)"
  },
  {
    "url": "https://careers.internationalsos.com/job/Blue-Bell-Security-Director-I%26A-PA/1444153100/",
    "title": "安全情报与分析总监 · Security Director I&A — International SOS",
    "body": "雇主、地点：International SOS；美国 Blue Bell，覆盖美洲。\n招聘公告：2026-11-25。截止日期未公布或暂未核实，以申请页面为准。\n<b>岗位职责</b>\n• 负责北美和南美区域安全情报团队领导及信息分析运营。\n• 监督分析产品质量、区域风险判断及危机期间的信息服务，为客户和内部管理层提供可执行研判。\n• 推动区域情报能力建设，协调安全服务与危机管理职能。\n<b>任职要求</b>\n• 安全情报、国际关系、政治学、安全研究等硕士或同等专业资历。\n• 具备高级情报业务领导、分析质量管理和危机支持能力。\n<b>招聘公告与申请入口</b>\n[查看招聘公告](https://careers.internationalsos.com/job/Blue-Bell-Security-Director-I%26A-PA/1444153100/)"
  },
  {
    "url": "https://careers.internationalsos.com/job/Security-Director-Assistance%2C-Asia-486018/1434718300/",
    "title": "亚洲安全援助总监 · Security Director, Assistance, Asia — International SOS",
    "body": "雇主、地点：International SOS；亚洲区域；具体办公地点见公告。\n招聘公告：2026-11-26。截止日期未公布或暂未核实，以申请页面为准。\n<b>岗位职责</b>\n• 领导亚洲区域安全援助职能及区域能力发展，统筹团队服务质量和专业工作交付。\n• 负责区域安全援助业务管理，推动安全援助计划与运营准备。\n<b>任职要求</b>\n• 相关公开招聘记录列明通常需10年以上安全援助交付与计划经验。\n• 具备军警、政府、NGO或企业在挑战性环境的派驻工作经验；亚洲地区经历更符合岗位背景。\n<b>招聘公告与申请入口</b>\n[查看招聘公告](https://careers.internationalsos.com/job/Security-Director-Assistance%2C-Asia-486018/1434718300/)\n[岗位完整条款备查](https://sg.linkedin.com/jobs/view/security-director-assistance-asia-at-international-sos-4182248549)"
  },
  {
    "url": "https://unglobaljobs.com/jobs/reliefweb/4238282",
    "title": "全球安全顾问 · Global Security Advisor — INSO",
    "body": "雇主、地点：国际非政府组织安全机构（INSO）；荷兰海牙。总部岗位。2026年11月13日发布，12月4日截止。\n<b>岗位职责</b>\n• 参与制定全球安全、危机及风险管理政策、模板和战略，运行国家办公室安全问责机制。\n• 审核国家办公室风险评估、安保计划、SOP及应急计划的有效性；开展现场支持、能力差距分析及纠正措施跟踪。\n• 指导区域总监及国家团队将安保需求纳入项目提案和年度计划，监督安全培训、简报及合规工作。\n• 管理副全球安全顾问，维护内部事件报告及季度安全绩效评分体系，支持组织层面的危机管理。\n<b>任职要求</b>\n• 至少5年人道主义安全管理经验，其中至少3年直接支持不安全或冲突后环境中的一线NGO。\n• 具有国家办公室风险管理、安保制度落实及跨文化协调能力。\n<b>优先条件</b>\n• 总部或全球层面的安全顾问工作经历。\n<b>招聘公告与申请入口</b>\n[查看INSO招聘列表](https://ngosafety.org/our-vacancies/)\n[查看岗位详情](https://unglobaljobs.com/jobs/reliefweb/4238282)"
  },
  {
    "url": "https://www.acted.org/en/jobs/syria-country-security-manager-damascus/",
    "title": "国家安全经理 · Country Security Manager — Acted",
    "body": "雇主、地点：Acted；叙利亚大马士革。6个月固定期限合同，尽快到岗。官网列为开放岗位，具体截止日期见申请入口。\n<b>岗位职责</b>\n• 领导国别安全部门，持续开展形势及风险分析，监督办公场所和项目点日常安保。\n• 编制与更新国家安全计划、SOP及应急预案，为国家总监和高级管理层提供建议。\n• 参加危机管理团队，负责安全报告、培训及新到任国际员工简报；设计培训模块并提交国家及总部审批。\n• 建立并维护安全联络网络，代表机构开展外部协调。\n<b>任职要求</b>\n• 至少3—5年不安全环境工作经验，具备安全管理及程序实施经历。\n• 能培训、组织及管理国际和属地员工，在变化环境下承担多项工作；愿意在偏远及基本生活条件下驻派。\n• 英语听说读写达到较高水平，能够独立工作。\n<b>优先条件</b>\n• 非洲、亚洲或中东经验；当地语言能力及区域工作经验。\n<b>工作安排及其他条件</b>\n• 6个月固定期限、国际员工合同资格；官网目前显示尽快到岗。\n• 税前月薪3300—4500欧元，另有每月300美元生活津贴；提供住宿、餐食、保险及按公告安排休假。\n<b>招聘公告与申请入口</b>\n[Acted官方岗位](https://www.acted.org/en/jobs/syria-country-security-manager-damascus/)"
  },
  {
    "url": "https://apply.workable.com/control-risks-6/j/017E0F6A15",
    "title": "情报分析师 · Intelligence Analyst（科技客户） — Control Risks",
    "body": "雇主、地点：Control Risks；新加坡。\n招聘公告：近期官网仍列出。截止日期未公布或暂未核实，以申请页面为准。\n<b>岗位职责</b>\n• 支持全球科技客户的威胁分析与公开来源情报（OSINT）业务，承担专业安全信息研究与风险分析。\n<b>任职要求</b>\n• 3—5年情报、保护性情报、OSINT、差旅安全、威胁管理、安全分析、风险管理或相关工作经历。\n<b>招聘公告与申请入口</b>\n[查看招聘公告](https://apply.workable.com/control-risks-6/j/017E0F6A15)\n[岗位完整条款备查](https://jobapplier.co/job/01a1f6cf-817f-7139-ab83-fc75b599b4fa/intelligence-analyst-at-control-risks)"
  },
  {
    "url": "https://apply.workable.com/control-risks-6/j/DC8A8CDAF4",
    "title": "情报分析师 · Intelligence Analyst（媒体客户） — Control Risks",
    "body": "雇主、地点：Control Risks；新加坡。\n招聘公告：近期官网仍列出；12个月合同。截止日期未公布或暂未核实，以申请页面为准。\n<b>岗位职责</b>\n• 为大型媒体客户提供风险情报分析，支持对新兴风险及危机的专业研判。\n<b>任职要求</b>\n• 至少2年情报、差旅安全、保护性情报、安全分析、威胁管理、风险管理或相关领域经验。\n<b>工作安排及其他条件</b>\n• 12个月合同。\n<b>招聘公告与申请入口</b>\n[查看招聘公告](https://apply.workable.com/control-risks-6/j/DC8A8CDAF4)\n[岗位完整条款备查](https://yubhub.co/job/intelligence-analyst-ad5e3109-d02/)"
  }
];
const path='careers/jobs.json';
const jobs=JSON.parse(readFileSync(path,'utf8'));
if(!Array.isArray(jobs)||jobs.length!==241||new Set(jobs.map(x=>x.id)).size!==241)throw Error('Expected original 241-record careers archive');
const found=new Set();
const revised=jobs.map(row=>{
 const matches=changes.filter(c=>row.title===c.title&&row.body.includes(c.url));
 if(matches.length===0)return row;
 if(matches.length!==1||found.has(matches[0].url))throw Error('Ambiguous match '+row.id);
 const c=matches[0];found.add(c.url);
 return {...row,body:c.body,...(c.closingDate?{closingDate:c.closingDate}:{}),updatedDate:'2026-11-30'};
});
if(found.size!==changes.length)throw Error('Partial match: '+found.size+' of '+changes.length+'; archive left unchanged');
writeFileSync(path,JSON.stringify(revised,null,2)+'\n');
console.log('CAREERS_DETAILS_APPLIED',found.size,'TOTAL',revised.length);
