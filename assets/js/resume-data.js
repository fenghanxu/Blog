/* ============================================================
   简历数据与本地存储
   - DEFAULT_RESUME 按用户提供的 Word 简历（副本冯汉栩.简历20201009.docx）逐段整理
   - resume.html（展示页）与 resume-edit.html（编辑页）共用 window.ResumeStore
   - 修改后写入 localStorage，展示页自动读取最新内容
   ============================================================ */
(() => {
  'use strict';

  const STORAGE_KEY = 'zjian.resume.v2';
  const VERSION = 2;

  const DEFAULT_RESUME = {
    "basics": {
      "name": "冯汉栩",
      "intent": "iOS开发工程师",
      "experience": "10年开发经验",
      "location": "广东佛山",
      "phone": "159 899 54385",
      "email": "1162851277@qq.com",
      "photo": ""
    },
    "education": [
      {
        "date": "2011.9-2014.6",
        "school": "顺德职业技术学院",
        "major": "电子信息工程技术"
      }
    ],
    "skills": {
      "badges": [
        {
          "label": "代码规范",
          "image": "assets/images/resume/qr-code.png"
        },
        {
          "label": "技术博客",
          "image": "assets/images/resume/qr-blog.png"
        },
        {
          "label": "测试规范",
          "image": ""
        },
        {
          "label": "AI开发规范",
          "image": ""
        }
      ],
      "lines": [
        "1.拥有独立开发App经验,掌握苹果上架整个流程,填写上架资料,配置profile文件,上架证书,推送证书",
        "2.熟练使用Ojective-C编程(3年实战),Swift编程(6年实战),Flutter(1年),SwiftUI(独立开发过一个项目)Uni-App(做过电商大部分模块,并打包上架)",
        "3.做过”电商”,”直播”,”社交”,”视频”,”音乐”,”蓝牙通讯”,”资讯”,”金融”,”教育”类项目",
        "4.熟悉使用Swift言语,用Alamofire,Moya进行网络底层封装,使用HandyJSON进行模型转换,使用Ojective-C语言,用AFN进行网络层封装,YYModel进行模型转换,使用Flutter(Dart语言),用Dio进行网络底层封装,JsonToDart进行模型转换.还会使用SwiftUI的控件UI布局",
        "5.写过第三方分享大家使用(DebugCenter调试工具)",
        "6.开发使用自己的一套代码规范和测试规范",
        "7.开发中无论OC,Swift,SwiftUI,Flutter有自己多年积累的工具类封装,UI封装方便开发,提高效率",
        "8.熟悉使用AVPlayer,AliyunPlayer,DOUAudioStreamer音乐播放器的使用",
        "9.熟悉使用VideoPlayer自定义视频播放器的开发.",
        "10.熟悉使用RunTime Api解决开发中的不同需求",
        "11.熟悉使用苹果内购,解决苹果内购丢单的问题",
        "12.熟悉使用AES,RSA,MD5加密",
        "13.熟悉使用HTTP,TCP等网络协议,JSON数据解析和XML数据解析",
        "14.熟悉使用微信支付,支付宝支付,农行对接,银联对接实现流程(都有上架经验)",
        "15.熟练使用蓝牙通讯套接字协议开发,已经写成一个工具类封装方便使用",
        "16.熟练使用MQTT通讯开发经验",
        "17.熟练使用WebRTC视频通讯经验",
        "18.熟练使用高德自定义瓦片地图渲染",
        "19.熟悉使用百度地图,高德地图,原生地图,友盟推送,极光推送,本地推送",
        "20.掌握iOS跟H5的交互,IM(融云,网易云信,UDesk,智齿的对接使用)",
        "21.熟悉使用iOS数据存储管理技术,通过使用NSUserDeafults,NSCoding,YYCache,进行数据的增删改查的操作即沙盒数据管理机制.",
        "22.熟悉使用UI编程,网络编程,多线程编程,UI控件封装,扩展,分类封装库的能力",
        "23.熟悉掌握XCode,Git,SVN,SourceThree,WebStorm,VSCode,HBuildX项目工具使用",
        "24.熟悉使用Xib,StoryBoard可视化编程,自定义控件,使用Autolayout,SizeClass通过约束对不同屏幕的竖屏进行适配及自动布局",
        "25.熟悉使用FirBase监测App崩溃",
        "26.Flutter经验:Dio(网络层封装),JsonToDart(模型转换),Widget(控件渲染布局),Provider(全局状态管理),Route(系统路由管理),ScreenUtil(屏幕适配),EasyFresh(上下拉刷新),OKTast(提示框),SharedPreferences(本地存储),FlutterMethodChannel(原生通讯)"
      ]
    },
    "works": [
      {
        "date": "2022.6-2024.3",
        "company": "库客音乐(美国上市)",
        "logo": "assets/images/resume/logo-nml.png",
        "photo": "",
        "projects": [
          {
            "name": "NML",
            "icon": "assets/images/resume/logo-nml.png"
          },
          {
            "name": "JAZZ",
            "icon": "assets/images/resume/logo-jazz.png"
          },
          {
            "name": "WORLD",
            "icon": "assets/images/resume/logo-world.png"
          },
          {
            "name": "SPOTUFY",
            "icon": "assets/images/resume/logo-spotify.png"
          },
          {
            "name": "MOODS",
            "icon": "assets/images/resume/logo-moods.png"
          }
        ],
        "paragraphs": [
          "项目内容：",
          "库克集团是宜家以多元化音乐版权为核心的综合音乐集团,涵盖了古典音乐为主的多元化音乐订阅和版权许可,只能音乐教育解决方案和国际音乐节平台的完整生态体系,个业务板块广泛协同,全面提供综合服务。",
          "工作描述：(Swift独立开发)",
          "1.负责iOS开发团队技术工作，包括针对开发需求的技术方案设计，开发指导，团队技能提升，提供iOS应用程序解决方案，设计框架，组建及核心实施技术等",
          "App的主要功能:",
          "2.再次启动App时screenKey未过期的情况下,实现自动登录,登录过程中每个30分钟重新获取新的screenKey",
          "3.DOUAudioStreamer播放器实现无缝播放功能",
          "4.喜欢的歌曲可以下载到本地进行离线播放",
          "5.也可以进行浏览播放记录",
          "6.可以把多首音乐添加到自定义文件夹,创建属于自己的歌单（文件夹可进行加密）",
          "7.实现国际化多语言功能.（开始本地化后来切换到线上下载文件实现多语言功能）",
          "8.添加我的喜欢功能,历史浏览功能,搜索功能",
          "9.清空缓存功能（播放过的歌曲，图片，浏览信息等）",
          "10.App播放可以进行单曲播放，循环播放，非循环播放，随机播放，顺序播放，切换前一首，后一首，快进10秒，后退10秒播放",
          "11.普通搜索歌曲信息，针对作曲家，作词家，乐队进行高级搜索",
          "12.播放的歌曲可以进行书签添加功能，下载打开可以进行接着播放",
          "技术要求：",
          "1.NML音乐播放器使用DOUAudioStreamer实现无缝播放,Jazz,World使用阿里云的播放器,Moods使用苹果的appmusic播放器同步链接播放(moods播放模式的修改跟随appmusic实现同步设置),Moods-spotify使用spotify同步连接播放（moods-spotify播放模式的修改跟随spotify实现同步设置）",
          "2.使用NetWork框架实现网络状态监听,解决开启VPN再去网络监听错乱的问题",
          "3.使用自己封装好的工具类，针对音乐UI进行封装控件使用，方便高效快速快发",
          "4.通过纯代码编写更高效的完成界面布局",
          "5.使用轻量级数据库(NSCoding)实现数据持久化及本地加载数据，沙盒的归档解档进行数据存储数据库。",
          "6.使用第三方框加载网络图片(Kingfisher)",
          "7.使用Kingfisher缓存方式解决无网络下打开下载好的歌曲能正常加载专辑图片",
          "8.使用Realm实现持久化保存专辑歌单",
          "9.使用断点续传的方式下载歌曲(mp3)心跳包的方式防止断网重连重新下载的问题",
          "10.使用Alamofire,Moya实现网络的底层封装",
          "11.使用HandyJSON进行模型转换"
        ]
      },
      {
        "date": "2021.8-2022.6",
        "company": "氢氧元素科技有限公司",
        "logo": "assets/images/resume/logo-qingdianliao.png",
        "photo": "",
        "projects": [
          {
            "name": "轻点聊",
            "icon": "assets/images/resume/logo-qingdianliao.png"
          }
        ],
        "paragraphs": [
          "项目内容：",
          "“轻点聊”是一款交友类App,里面有视频聊天，电话聊天，即时通讯,短视频播放，发送动态附近的人观看。可以充值送礼物等等。",
          "工作描述：(Swift开发)",
          "1.负责iOS开发团队技术工作，包括针对开发需求的技术方案设计，开发指导，团队技能提升，提供iOS应用程序解决方案，设计框架，组建及核心实施技术等",
          "2.协助组长的分配任务进行开发。配合各个部门开展工作，有问题及时沟通",
          "技术要求：",
          "IM的即时通讯，懂得使用融云的对接流程和调试",
          "使用融云对接进行音频通话功能",
          "自定义会话列表页",
          "懂得对用户的头像，昵名进行管理，显示",
          "自定义私聊页面",
          "自定义不同类型消息cell的显示",
          "自定义输入的区域",
          "项目使用Alamofire，Moya进行网络层的封装",
          "使用第三方框加载网络图片(Kingfisher)",
          "10.使用AVPlayer自定义制作视频播放器",
          "11.自定义带节点切换,点击进度条切换播放进度,预加载进度显示，视频进度条",
          "12.使用SnapKit进行控件的约束",
          "13.懂得使用Protocol Buffer制作数据模型",
          "14.封装UI控件实现UI的链式布局，加快布局速度",
          "项目负责的模块：",
          "融云 - 聊天列表页（自定义），私聊页面（自定义）",
          "登录页面,注册页面，绑定手机页面，实名认证页面",
          "打招呼功能",
          "个人秀视频列表",
          "个人动态发布功能（包括发布动态页面,可以发布视频，图片，文本，广场可以查看不同用户的动态，点击可以进入动态详情）",
          "动态列表页面(包括图文混排,可以展示视频类型)",
          "动态详情页面",
          "好友关注功能(个人详情页点击关注好友按钮调用接口逻辑,个人中心进入好友关注页，可以点击取消关注，点击cell进入好友详情页，页面的上下拉刷新)",
          "礼物展馆页面，历史浏览记录页面，充值页面，我的收益页面",
          "我的特效(特权特效页,活动特效页,购买特效页)",
          "任务中心，任务中心说明页，特惠礼包(新用户首充)，我的钻石页面，我的勋章页面",
          "我的页面，个人编辑页，我的等级页面，我的状态设置页面",
          "我的粉丝页"
        ]
      },
      {
        "date": "2021.05-2021.8",
        "company": "天行客科技信息有限公司",
        "logo": "assets/images/resume/logo-luke.png",
        "photo": "",
        "projects": [
          {
            "name": "鲁克资讯",
            "icon": "assets/images/resume/logo-luke.png"
          }
        ],
        "paragraphs": [
          "项目内容：",
          "鲁克资讯是一款有全面，精准的头条体育资讯，以及实时搜索热榜，可随时了解身边事。里面功能包括：篮球，足球，搞笑，小说，八卦娱乐资讯可能，可以进行个人发表文章，发帖，回复于一体，提供舒适的娱乐服务。",
          "工作描述：(OC语言独立开发)",
          "1.负债整个App的所有功能的独立开发。(资讯模块，资讯详情，新闻类型设置，友盟分享，第三方登录，友盟推送，友盟埋点，登录页面（第三方登陆，微信，支付宝，新浪），个人中心，个人信息设置等)",
          "2.编写开发功能文档，测试文档。",
          "3.生成项目描述文件，开发证书，发布证书，填写App上架所需的资料。",
          "4.日常开发讨论，开发实施技术方案",
          "5.文章评论功能，互评功能",
          "6.个人中心页面",
          "7.我的评论列表(包含回复用户评论功能，删除评论)",
          "8.文章举报页面",
          "9.用户反馈页面",
          "10.收藏列表页",
          "11.历史浏览列表页",
          "12.充值页面",
          "13.我的金币页面",
          "14.金币兑换页面",
          "15.分享功能（友盟分享）",
          "16.球队投注页面",
          "17.球队列表页，球队详情页面，人物详情页",
          "技术要求：",
          "项目使用到JXCategoryView，需要滑动上下左右所动模块有一定的理解。",
          "用到微信,QQ,微博第三方分享和登录功能",
          "使用内购开通会员和充值金币",
          "使用到开平广告，列表浏览广告的嵌入。广告展示不卡顿，加载失败有一定的研究，定时广告开关展示。",
          "广告的跳转使用封装好的路由模块(Route)实现,可跳转AppStore下载App,可跳转App固定页面进行推销商品。",
          "项目使用RSA加密解密，每一篇文章获取回来是被加密的都需要进行解密才能看到内容",
          "项目网络层使用AFN进行封装，再根据公司提供的接口再封装一层",
          "UI布局的约束使用NerdyUI进行约束(使用UI的链式布局，更加方便快捷)"
        ]
      },
      {
        "date": "2021.2-2021.9",
        "company": "广州市智禾电子科技有限公司(接外包项目)",
        "logo": "assets/images/resume/logo-tige.png",
        "photo": "assets/images/resume/photo-tige.jpg",
        "projects": [
          {
            "name": "体格大师",
            "icon": "assets/images/resume/logo-tige-app.png"
          }
        ],
        "paragraphs": [
          "项目内容：",
          "广州市智禾电子科技有限公司倡导运动减肥,科学健身的理念,自主研制开发了运用生物电阻抗技术(BIA)的人体体质健康检测仪--体格大师。",
          "工作描述：(Swift) (OC 独立开发)(蓝牙对接项目)",
          "负责iOS开发团队技术工作，包括针对开发需求的技术方案设计，开发指导，团队技能提升，提供iOS应用程序解决方案，设计框架，组建及核心实施技术等",
          "iOS应用的框架搭建，技术设计与开发，iOS组件设计与开发，iOS代码质量控制，优化，熟练掌握iOS界面绘制，后台运行，数据存储，网络通讯等原理，并在日常开发实践中贯彻执行。",
          "参与软件需求分析，进行模块需求设计，模块详细设计，代码编写，测试等工作，对软件质量负责。",
          "对移动和互联技术有强烈兴趣，富与钻研和探索精神，具有良好的分析问题和解决问题的能力，勇于面对挑战性问题；",
          "根据需求，进行iOS版本应用的更新和实现。",
          "对iOS平台开发技术进行研究，根据开发过程中的而体验对产品提出改进建议；",
          "根据开发规范和项目流程编写相关技术文档。",
          "对产品有强烈的责任心，能够多和后台沟通。",
          "模块封装,类的扩展封装方便项目的日后维护与开发。",
          "发布上架",
          "技术要求：",
          "根据公司给予的电子称,里面芯片已经写好了通讯协议,链接iPhone的手机蓝牙进行开发。",
          "整个的蓝牙的开发模块由自己独立完成",
          "使用自己封装好的工具类，电商专用UI控件，方便高效快速快发",
          "使用轻量级数据库(NSCoding)实现数据持久化及本地加载数据，沙盒的归档解档进行数据存储数据库。",
          "使用第三方框加载网络图片(Kingfisher)",
          "使用Alamofire,Moya实现网络的底层封装",
          "使用HandyJSON进行模型转换",
          "项目负责模块：",
          "整个App的开发由自己独立完成.包括UI,网络,MVVM的架构,蓝牙模块的开发,ViewModel数据的双向更新",
          "app的日常维护和更新上架",
          "积极向团队返回开发中发现的问题并解决用户返回的问题"
        ]
      },
      {
        "date": "2019.3-2021.2",
        "company": "慧聪拿货商城",
        "logo": "assets/images/resume/logo-nahuo.png",
        "photo": "",
        "projects": [
          {
            "name": "拿货商城",
            "icon": "assets/images/resume/logo-nahuo.png"
          },
          {
            "name": "拿货政企版",
            "icon": "assets/images/resume/logo-nahuo-zhengqi.jpg"
          },
          {
            "name": "拿货心选",
            "icon": "assets/images/resume/logo-nahuo-xinxuan.png"
          }
        ],
        "paragraphs": [
          "项目内容：",
          "“拿货商城”是专业的家电电商批发平台(B2B,P2P)并与各大知名品牌厂家建立长久稳定的供应链关系,为您提供一站式配送服务。本公司有美的，格兰仕，奔腾，尚朋堂等厂家合作，为广大用户提供一个放心，优惠，方便的选购平台，手机下单，配送到家的精心服务。",
          "工作描述：(OC独立开发  uni-app上架)  用Flutter写过"
        ]
      },
      {
        "date": "2016.9-2018.10",
        "company": "膳品科技有限公司",
        "logo": "assets/images/resume/logo-shanpin.png",
        "photo": "",
        "projects": [
          {
            "name": "膳品宅送",
            "icon": "assets/images/resume/logo-zhaisong.png"
          },
          {
            "name": "膳小二(独立开发)",
            "icon": "assets/images/resume/logo-shanxiaoer.png"
          },
          {
            "name": "膳老板",
            "icon": "assets/images/resume/logo-shanlaoban.png"
          }
        ],
        "paragraphs": [
          "项目内容：",
          "“膳品宅送”是专业的生鲜电商配送平台并在各个大农贸市场设立线下配送点,为您提供生鲜食材采集配送服务。本公司与广州内的各大市场合作，为广大用户提供一个放心，新鲜，方便的配送平台，网上买菜，手机下单，配送到家的精心服务。",
          "工作描述：(Swift语言：带领团队开发)",
          "1.负责iOS开发团队技术工作，包括针对开发需求的技术方案设计，开发指导，团队技能提升，提供iOS应用程序解决方案，设计框架，组建及核心实施技术等。",
          "2.参与软件需求分析，进行模块需求设计，模块详细设计，代码编写，测试等工作，对软件质量负责。",
          "3.对移动和互联技术有强烈兴趣，富与钻研和探索精神，具有良好的分析问题和解决问题的能力，勇于面对挑战性问题。",
          "4.根据开发规范和项目流程编写相关技术文档，底层的基本构建，模块封装,类的扩展封，发布上架。",
          "5.根据需求，进行iOS版本应用的更新和实现。",
          "技术要求：",
          "1.电商的项目都使用MVVM架构自定义类创建类库，Block代理回调，属性进行传值操作，纯代码编程界面布局。",
          "2.使用自己封装好的工具类，电商专用UI控件，方便高效快速快发。",
          "3.使用智齿(IM)即时通讯.",
          "4.支付宝，微信，农行，银联的对接",
          "5.浮窗可移动登录按键",
          "6.使用第三方框加载网络图片(AFN)",
          "7.使用第三方框架做界面布局 (NerdyUI)",
          "8.使用微信第三方登录，手机验证码注册。",
          "9.使用YYCache缓存机制实现数据持久化操作.",
          "10.使用多个自定义封装控件方便自己的调用",
          "项目负责模块：",
          "拿货商城，拿货政企版，膳小二，是本人亲力亲为，完全独立开发的app。",
          "app包含多个功能，如：秒杀功能，积分商城，拼团功能，购物车，订单列表，地址页面，支付功能，发票管理，历史查看，商品搜索功能，收藏列表，推手榜单，拿货新闻，智齿IM通讯，源头工厂，优惠劵功能，惠容企，每日好店，营销活动，菜谱功能，高德导航，地图热点搜索，微信分享，微信登录，极光推送等功能。"
        ]
      },
      {
        "date": "2024.06-2024.9",
        "company": "广州康豆米信息科技有限公司",
        "logo": "assets/images/resume/logo-kangdoumi.png",
        "photo": "",
        "projects": [
          {
            "name": "康豆米",
            "icon": "assets/images/resume/logo-kangdoumi.png"
          }
        ],
        "paragraphs": [
          "项目内容：(uni-pp语言 vue3.0)",
          "康豆米优选购商城，是一家集商品销售、服务、社交娱乐于一体的综合性电商平台。通过严格的供应链管理为消费者提供优质的商品，并满足丰富多样性的购物需求；为商家解决商品销售过程中的库存，渠道，技术，资金等一系列问题并助力品牌价值提升，解决实体企业的生产利润问题；为商品销售者创造价值回报，解决创业收入问题。平台通过人文与价值的互通，形成自经营、生产、购物娱乐等全生态发展体系，满足人人消费、人人创业、人人致富的多元化需求，康豆米发展理念-----利他.创新.塑造价值",
          "工作描述：",
          "负责iOS开发团队技术工作，包括针对开发需求的技术方案设计，开发指导，团队技能提升，提供iOS应用程序解决方案，设计框架，组建及核心实施技术等",
          "iOS应用的框架搭建，技术设计与开发，iOS组件设计与开发，iOS代码质量控制，优化，熟练掌握iOS界面绘制，后台运行，数据存储，网络通讯等原理，并在日常开发实践中贯彻执行。",
          "参与软件需求分析，进行模块需求设计，模块详细设计，代码编写，测试等工作，对软件质量负责。",
          "对移动和互联技术有强烈兴趣，富与钻研和探索精神，具有良好的分析问题和解决问题的能力，勇于面对挑战性问题；",
          "发布上架",
          "技术要求：",
          "使用iOS的插件开发，uni-app跟iOS原生的交互桥接，插件开发，项目对接招商银行支付需要用到iOS原生的接口开发，开发好打包模块安装到uni-app项目提供API进行使用。",
          "项目使用VUE3.0的语法和uni-app自带的常用组件还有自定义组件布局，使用css语法进行约束。",
          "使用uni.request进行网络请求，网络层的封装和接口业务层的开发。",
          "懂得使用模块化开发，组件化开发，对复杂的页面结构进行抽取",
          "懂得使用响应式定义属性reactive(响应式函数)，ref(响应式值)，computed(计算型属性)，defineProps，v-bind(数据绑定)，v-model(数据双向绑定)，v-on(监听DOM事件)，v-once(单次渲染元素组件)，v-html(输出HTMKL内容)，watch(监听器)，props(属性的数据传递)，emits(事件声明)",
          "负责模块：",
          "1.银行大额支付的对接(插件开发开发)，2.分享功能（极光分享），3.推送功能（极光推送），4.昨日热卖，5.选购中心，6.好店好货，7.精品爆款，8.礼尚往来，9.出价功能，10.猜价功能，11.品牌秒杀功能，12.甄选酒世界，13.奢侈品专区，14.帮卖功能，15.新品预售，16.购物车功能，17.发票功能，18.登录功能的开发，20.今日上新，21我的订单，22.订单详情，23.地址列表控制器，24.新建地址页面，25.我的收藏功能，26.浏览记录功能，27.消费权益页面"
        ]
      }
    ]
  };

  function clone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  function text(value) {
    return String(value == null ? '' : value).replace(/\r\n?/g, '\n').trim();
  }

  function list(value) {
    if (Array.isArray(value)) return value.map(text).filter(Boolean);
    if (!value) return [];
    return text(value).split(/\n+/).map((line) => line.trim()).filter(Boolean);
  }

  /* 技术技能条目统一按 1、2、3… 顺序编号：去掉行首旧编号（如 "8."、"12、"）后按当前顺序重排，
     默认数据与本地已保存的旧数据都会在读取时校正为连续编号 */
  function renumberSkills(lines) {
    return lines.map((line, index) => (index + 1) + '.' + line.replace(/^\s*\d+\s*[.、．。)）]\s*/, ''));
  }

  /* 只接受站内简历图片、data URL 与 http(s) 链接，避免把奇怪协议写进 src */
  function image(value) {
    const src = text(value);
    if (!src) return '';
    if (/^data:image\/(png|jpe?g|gif|webp|svg\+xml);base64,[a-z0-9+/=\s]+$/i.test(src)) return src;
    if (/^assets\/images\/resume\/[A-Za-z0-9._-]+$/.test(src)) return src;
    if (/^https?:\/\/[^\s"'<>]+$/i.test(src)) return src;
    return '';
  }

  function normalizeBasics(input) {
    const source = input && typeof input === 'object' ? input : {};
    return {
      name: text(source.name),
      intent: text(source.intent),
      experience: text(source.experience),
      location: text(source.location),
      phone: text(source.phone),
      email: text(source.email),
      photo: image(source.photo)
    };
  }

  function normalizeEducation(input) {
    const listInput = Array.isArray(input) ? input : [];
    return listInput.map((item) => ({
      date: text(item && item.date),
      school: text(item && item.school),
      major: text(item && item.major)
    })).filter((item) => item.date || item.school || item.major);
  }

  function normalizeSkills(input) {
    const source = input && typeof input === 'object' ? input : {};
    const badges = Array.isArray(source.badges) ? source.badges : [];
    return {
      badges: badges.map((item) => ({
        label: text(item && item.label),
        image: image(item && item.image)
      })).filter((item) => item.label || item.image),
      lines: renumberSkills(list(source.lines))
    };
  }

  function normalizeWorks(input) {
    const listInput = Array.isArray(input) ? input : [];
    return listInput.map((item) => {
      const source = item && typeof item === 'object' ? item : {};
      const projects = Array.isArray(source.projects) ? source.projects : [];
      return {
        date: text(source.date),
        company: text(source.company),
        logo: image(source.logo),
        photo: image(source.photo),
        /* 左侧栏共 4 张图：主图标 logo + 配图 photo / photo2 / photo3，按顺序竖向排列 */
        photo2: image(source.photo2),
        photo3: image(source.photo3),
        projects: projects.map((project) => ({
          name: text(project && project.name),
          icon: image(project && project.icon)
        })).filter((project) => project.name || project.icon),
        paragraphs: list(source.paragraphs)
      };
    }).filter((item) => item.date || item.company || item.logo || item.photo || item.photo2 || item.photo3 || item.projects.length || item.paragraphs.length);
  }

  function normalizeResume(input) {
    const source = input && typeof input === 'object' ? input : {};
    return {
      basics: normalizeBasics(source.basics),
      education: normalizeEducation(source.education),
      skills: normalizeSkills(source.skills),
      works: normalizeWorks(source.works)
    };
  }

  function defaultResume() {
    return normalizeResume(clone(DEFAULT_RESUME));
  }

  function readEnvelope() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return null;
      if (parsed.data && typeof parsed.data === 'object') {
        return { data: parsed.data, updatedAt: text(parsed.updatedAt), version: parsed.version };
      }
      return { data: parsed, updatedAt: '', version: 0 };
    } catch (error) {
      return null;
    }
  }

  function load() {
    const envelope = readEnvelope();
    return envelope ? normalizeResume(envelope.data) : defaultResume();
  }

  function save(value) {
    const data = normalizeResume(value);
    const envelope = {
      version: VERSION,
      updatedAt: new Date().toISOString(),
      data: data
    };
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(envelope));
    } catch (error) {
      const wrapped = new Error('本地存储空间不足，保存失败。请尝试压缩图片或清理浏览器站点数据。');
      wrapped.cause = error;
      throw wrapped;
    }
    return data;
  }

  function reset() {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch (error) {
      // 本地存储不可用时，仍然返回默认简历。
    }
    return defaultResume();
  }

  function updatedAt() {
    const envelope = readEnvelope();
    return envelope ? text(envelope.updatedAt) : '';
  }

  function hasSaved() {
    return readEnvelope() != null;
  }

  function formatUpdatedAt(value) {
    const date = new Date(value);
    if (!value || Number.isNaN(date.getTime())) return '';
    const pad = (num) => String(num).padStart(2, '0');
    return date.getFullYear() + '-' + pad(date.getMonth() + 1) + '-' + pad(date.getDate()) + ' ' + pad(date.getHours()) + ':' + pad(date.getMinutes());
  }

  window.ResumeStore = {
    STORAGE_KEY: STORAGE_KEY,
    defaultResume: defaultResume,
    normalizeResume: normalizeResume,
    load: load,
    save: save,
    reset: reset,
    updatedAt: updatedAt,
    hasSaved: hasSaved,
    formatUpdatedAt: formatUpdatedAt
  };
})();
