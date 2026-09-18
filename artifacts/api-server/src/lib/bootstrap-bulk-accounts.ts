import { db, employeesTable } from "@workspace/db";
import { eq } from "drizzle-orm";

type SeedCredential = {
  employeeId: string;
  name: string;
  passwordHash: string;
  role: "employee" | "admin";
};

// 1 dedicated trainer/admin account + 100 advisor accounts, all with real password
// hashes (scrypt, matching lib/password.ts exactly). Plaintext passwords are NOT stored
// here -- they were generated once and delivered separately as a CSV file to keep.
const BULK_CREDENTIALS: SeedCredential[] = [
  { employeeId: "CX-TRAINER01", name: "Trainer Admin", passwordHash: "scrypt$640ebb681d1aa6de81a3b80a8bf70e55$bbdb3a35579e9ecfbf5715bafb10a74031e3bc8a651c4eedd5e8148f0e5ae0710aa7c01c0dc66b94724e1ebe8d7cf92c84ebd0f67a080c8f2306e198de7c951b", role: "admin" },
  { employeeId: "CX-ADV001", name: "Advisor 001", passwordHash: "scrypt$e0c42ee123b392e5d83e6f39e7ffa005$b4a6a370230086ff1a482d559e6ad9b5544bc40e083484dc0c054425cf64ac71733178020c94c6191bf724abac31bae26df5ad95c80d4d32938019d166b10d8d", role: "employee" },
  { employeeId: "CX-ADV002", name: "Advisor 002", passwordHash: "scrypt$052b2fdb5cd3ba9565da6c0cd0db8ce2$07943d962a5ddf444a829d2ef2ecf5d4f38c9d6fe641254ec7858d5102e2367f2864c9f4eb18403afe6e28569cf13efba9f1fd34582d5c28fe08f13b7d487e8a", role: "employee" },
  { employeeId: "CX-ADV003", name: "Advisor 003", passwordHash: "scrypt$59886fb4e9319fcc641b757b849d5cf2$e75f84fed5a23c9ff6d2c1dfdde435bd1b24cd454e7805b6736b9a018380a038bc8667955c434c03293b7a214fb3de8471dbe59e6dd984fb3e2d1501c0799938", role: "employee" },
  { employeeId: "CX-ADV004", name: "Advisor 004", passwordHash: "scrypt$e67ac376ec0a8bba75f577698b720614$13abf49d51622895015fb831ce733ef77eebd6d61b83cc2711921be84282ea04477b8428b4bc68b2342fb33d9d4d866ac18d9d5659131014ebd51e73fcae4f2e", role: "employee" },
  { employeeId: "CX-ADV005", name: "Advisor 005", passwordHash: "scrypt$28464eb76c8bb99315f72c9494ee4564$4aa43026633bdae5f83957c5f9903953196dd81a19c5b9a6613257a85323106a5e3b7c98c4f66ab3c5e13aec97a7db978309b500ddfbf45300f4bd1664366f72", role: "employee" },
  { employeeId: "CX-ADV006", name: "Advisor 006", passwordHash: "scrypt$9ac16d3b78d57962ab2386ce38ecc969$946f3e2fd37f70a2a3b6915a20b750de2ffc5f75ebbae99d16a219c2a7937feb9a8521413e00fb335c0a2540cbc666d97d22c3d1e75cb38a8206aa89c7d89711", role: "employee" },
  { employeeId: "CX-ADV007", name: "Advisor 007", passwordHash: "scrypt$033d132719f138b49cef6aaa802a156e$52d5387d83c368f2a95f3f96df8f8cb25469042ed69d7a1cdf27f9f92fde98451cc71dcefdb66daadb3d5e8f8b2c244ea578ad7cb5f4f4338011b6f11747f659", role: "employee" },
  { employeeId: "CX-ADV008", name: "Advisor 008", passwordHash: "scrypt$b53cf59dfaeb2a0a8543af18a5adfe74$1f5beca4f906959fa25ffdfb19e07d43c3703f6d136709bdd1fe208b42ea204bd0fa67358ce5a9e59035ce530cb3dec1442c52426e12bec45f8c8b5def34a3f7", role: "employee" },
  { employeeId: "CX-ADV009", name: "Advisor 009", passwordHash: "scrypt$0d25d1dae5bd74fbccffd09586ba359c$d36ec79495e5af8a4f0d056d44fb2e7ab2961aa18e2adfccf058210c72f60b9904cad5e4e2b2bf67de83bf5df7af2235423a5787cd9894bc979a3881bc812367", role: "employee" },
  { employeeId: "CX-ADV010", name: "Advisor 010", passwordHash: "scrypt$813afed697fae261242dd0a785aecef6$064a2b3b10ba9e596fbe9b0e2b35a4400d950f96c3acf7d2a88785267636d9fa24140955a654e686d03460cf9b85f66fa52162925006963541621580d58a4964", role: "employee" },
  { employeeId: "CX-ADV011", name: "Advisor 011", passwordHash: "scrypt$647a6259acd54d02af19d6538530c994$fdc2fe12f2f77b94aaf88f8cd66b3f73517138b4bc83326d4ddd867cc46bd8bf013994d878449294347a0d26eb20eced9a907b5e1c477facf30fddc364d40ffe", role: "employee" },
  { employeeId: "CX-ADV012", name: "Advisor 012", passwordHash: "scrypt$a0b8e57c0e648367652044843bcff46b$80eec0315aa37f3acb5c513545351e6aef9fc91593a7304dd29b7a7018276fd9debe56ddd2f8b126233606e62cd79f9bf6d52221c8d49ff754db2b3dd7391941", role: "employee" },
  { employeeId: "CX-ADV013", name: "Advisor 013", passwordHash: "scrypt$a4961a3d591549053c465e065a40c406$bfd59774425129c7337e81415771629d53c6f7cdc6a55c1b3dd953431bf0de7eaba69f3e002aa87f94a11d182d57757b775a3884cdeefbfbb4d4923e89b9e2ff", role: "employee" },
  { employeeId: "CX-ADV014", name: "Advisor 014", passwordHash: "scrypt$3b006c5c07a10945cca8ec6924796a45$98916310d6b3032f2aedda29b386a64d9fe4f4b962fb12833d7dd0c8e447dbc315d7406651a83e429b3f0398025505eff624126d46f6280e02fb30ebe3686d26", role: "employee" },
  { employeeId: "CX-ADV015", name: "Advisor 015", passwordHash: "scrypt$f24e9a777ff43c562079050bf266b8a5$7926244a725bc97bb2086779a75ab169d4055486c66c71d530f6482a3d707d13da2db4128d468ff6db6ae511e8e652c01b88e250f6d7d6b0cfaf6257270f3019", role: "employee" },
  { employeeId: "CX-ADV016", name: "Advisor 016", passwordHash: "scrypt$2d113ff25ed6a3fceece95c538491aed$27b97108bcc5961c0751b2a4a083713231120e89fca3be24c71734610f779be7735e95b5d075315e323ff7c4ca27429eed1e15b2087a111c13a679f8077266d0", role: "employee" },
  { employeeId: "CX-ADV017", name: "Advisor 017", passwordHash: "scrypt$3716f7c199540cfe54342235c259f6c6$fadb03cc8b722c0ccee6127eebbcab03968dc3aa8736a41943610e0519c960658d7c00c88a6fac2f298fcb4fc5ee30457bc93e8c60dbca17520d5e7c614b7434", role: "employee" },
  { employeeId: "CX-ADV018", name: "Advisor 018", passwordHash: "scrypt$9a82922d12b5ea374ab0547b09e1a81e$387a01ffc44a792608af6afe44f248d1f60269f9c7635fbce9d17f2d45f41297df94642fdd86a09611d94089e73aff0c4fd7afac4cc249026422067072ead5c7", role: "employee" },
  { employeeId: "CX-ADV019", name: "Advisor 019", passwordHash: "scrypt$c8f3a9400edd663b314a57d7144d73e6$c0cc70cfbb16d0a314ab9e73cab052530332c5b691257b0279ff80000bd357df8c6df4776f4758f9eaad26153607543da58a394b1e78c198e3dbcc50769a67c9", role: "employee" },
  { employeeId: "CX-ADV020", name: "Advisor 020", passwordHash: "scrypt$8702c466d255b459e7f2095e968557ab$797c7ed3f2e6ba3f40904633321ef1102b520c84d640963ac2bae5907a728ba4915e7bf19acce3b1da3556af53c846f2a4c243ab740c702ce9f5d722d4e48d4c", role: "employee" },
  { employeeId: "CX-ADV021", name: "Advisor 021", passwordHash: "scrypt$21d4432201a42b7b2aafa2fcfeb102c2$9c4a691257cd0f1cf0439dc3b91ce9baf495990d5fe620016af7111091ab40e91d4129c3f3fd442b211eec41a5acf67a27f47aceb652bb4ce46a0b15ac007a9c", role: "employee" },
  { employeeId: "CX-ADV022", name: "Advisor 022", passwordHash: "scrypt$589f99808f0b51bd9f6dff51ad5538ee$39666a40508d863cc5dc460096c099fc931d22be11e7ff11cb11e7cdbb2ce197612c676c34fe587267508e5295c517c93990db03e610ebd23eca7442056b3594", role: "employee" },
  { employeeId: "CX-ADV023", name: "Advisor 023", passwordHash: "scrypt$6c882315183bac3b71005d282e9e90c5$340f0f68090159f588e4946cf97e960e8fe5d0718e6bd268da9022ac34c3abb1541cfedb383aada6b4ecad6a3c69c42ee83cc734144911d54b322825643a7c79", role: "employee" },
  { employeeId: "CX-ADV024", name: "Advisor 024", passwordHash: "scrypt$4301f5c496766e3157a0cf9222254644$ec215c133451dbb387ffaef174711f9c020ddd0219e848e9a01142db7dd07306413db669d2a8465039e4674ff788162e4e61ea9cb7b000201d06f71e388857c6", role: "employee" },
  { employeeId: "CX-ADV025", name: "Advisor 025", passwordHash: "scrypt$6e6f01dd5b0159e2991522bdf8380e61$e3a65906fc5e221e69e988c504121503cfc75fa2244e1ca9ddaa5f97abb9add00506da197ff409a2b11a7ae757ec36d4268d2a299f6e24948dcf1ef32d5b0898", role: "employee" },
  { employeeId: "CX-ADV026", name: "Advisor 026", passwordHash: "scrypt$f368b9085185a1cf7e245697c216767f$c01a43fa932864645276741b94b045c14b259ca2a26346776adf67205c826a8516fc29ac98fddc2d833fb9b18465385a37ed8589df88c430b2e759e8d7a44f1b", role: "employee" },
  { employeeId: "CX-ADV027", name: "Advisor 027", passwordHash: "scrypt$096c1816c45595a89bfc35d6b93f8be5$4ef32279b07a98ee5f989d08549e50ab86a60a383252db8845bc767d359949982db1a2f04eb24f3ad9a373e9fe6ef123f1c93bcec4622a59bfb3d30f2aa6ef62", role: "employee" },
  { employeeId: "CX-ADV028", name: "Advisor 028", passwordHash: "scrypt$4a9f2f3a98126fe16c981063aa062d98$b83b004dc48a4501780a3b36e2f185ab5014c96bf69c264b371eeab2abee27bf07afd3770ffdcf98d771742912c13974e00a4d56b56740d8515a52ef4dcd140b", role: "employee" },
  { employeeId: "CX-ADV029", name: "Advisor 029", passwordHash: "scrypt$e841bed82948eaf740ac5700a32ed858$4cd0bc564eac02e8d68411a8d28d5ce8519f05ad44b737793b6845a7616dfe10b9b7654c443aa2e25b6a483dc32a936f9618130d92639f47d05dc1571f6b1f9e", role: "employee" },
  { employeeId: "CX-ADV030", name: "Advisor 030", passwordHash: "scrypt$90b82f1fac89bad996d2d1d8cda1aef9$dccdfc728300195eca1b549b5b25884894210e35f5c58ee612f071c5f4b3bd2c4931b61c5677a5f5f5fdd5fb67d5febc327b077dbb39b4c32f7a99980b68165e", role: "employee" },
  { employeeId: "CX-ADV031", name: "Advisor 031", passwordHash: "scrypt$93b31e6ecabb5616155798ed9099a839$85ad27a3285d3e283e9698decbc78cd9521be7d6a73c51d99bd4027c90040c33a1e2668a884d10fb493a070b431ef724f59d3e29a7dc8d28337e7fa6844673c7", role: "employee" },
  { employeeId: "CX-ADV032", name: "Advisor 032", passwordHash: "scrypt$4a3029f19efca1dbdc12a5681d5f75b5$1a62aa6fdc60a375844d89ea643bcebf50670b82af7de99a41d1ccae3cc1587e6bc49c498bee8bd89424b392288728eb3c214f3c85d5ae8e4344d29bca011029", role: "employee" },
  { employeeId: "CX-ADV033", name: "Advisor 033", passwordHash: "scrypt$b57e2ad7a0066ac734eab9e55446bd6b$6d1600ff7da2e25becd06951005934cf84955e91ec9a4fe6fa67fb8ecb2438ba18bff0c74d7762a287838b18672840a91df2d1a30943764e2b85d609f43ccbed", role: "employee" },
  { employeeId: "CX-ADV034", name: "Advisor 034", passwordHash: "scrypt$83f42d810d76e5d654b5eeacc9987c8f$2f60219300dabe39aa5c1e3b07658b6a525084a20385af34723f503d4e6dd389e57ae99d8b9a5dd9b8fc5c89923aaa88b96e83eeb10b0b413933b2824b56aa23", role: "employee" },
  { employeeId: "CX-ADV035", name: "Advisor 035", passwordHash: "scrypt$cc8ba23eb75dfd9607091345eb962fcc$8c28b57608d637ff4806827163663d9ee6631c36e8cba81b28719a8b90cef3a9bab139be35b380805eb90de949d99333a747049179afcb36c92cf94dd4fab27b", role: "employee" },
  { employeeId: "CX-ADV036", name: "Advisor 036", passwordHash: "scrypt$7b5556f4a20fe984988de78faa425ce9$76eed5a7cdc51487ed5b1f907c6e1dfd9b662969699aac21450008823f4d188e7ec0c0fbd74298d8bdb062e4a038f193e5844900b1d4c28eec8c6907dda5f47e", role: "employee" },
  { employeeId: "CX-ADV037", name: "Advisor 037", passwordHash: "scrypt$a3da1d77bdb9604b1fb052c8c8c0925c$30765275baa7ae6b7d94b5401470a4c2280832172c5dbcd872de0e7b61e47b008338b09cd1c304226dc158d1db19b503b772a5cc541841ecd220ecc4402f9536", role: "employee" },
  { employeeId: "CX-ADV038", name: "Advisor 038", passwordHash: "scrypt$23019f2873d6c0f3bab0609f71d6c75e$58866e7d13b2039f2602c50f74f8f62375b0e0407991206e9eaea9f71264bc944223927c003887df3a187dfbac41c6f7b993a8cce8bb424b90a92ef70771025b", role: "employee" },
  { employeeId: "CX-ADV039", name: "Advisor 039", passwordHash: "scrypt$73cc73078366e7f3c78154a52ace951d$206bbf2328de05f45c862ea085c071dbd6aeba30e4fb82c5c1d1045329b1ab23b3b35bfb3c3fe4518c1ca1bbaf6d7a1fdb2e7fe041f3a786111d0c56ef4f78e6", role: "employee" },
  { employeeId: "CX-ADV040", name: "Advisor 040", passwordHash: "scrypt$406d5313f790f0832df28bccea88ecb2$851ea66d390f95d43ec9e92660e03f8d52d0bb95482119767728293b3e8f347ef15bf1c30234ff8885005b19c07b9b90f0572cc2039e496eb63ddd9ad835e681", role: "employee" },
  { employeeId: "CX-ADV041", name: "Advisor 041", passwordHash: "scrypt$401267b6562b0306e7f56adc82989ded$cf9bd821ab2a66947a37738c9445a0b071172a4630e4dc350a5633ec7f29b5145fdcc5d789c52b10da8dbd6c2de89218b15a4832991682b724f7e1dcf6dc44e7", role: "employee" },
  { employeeId: "CX-ADV042", name: "Advisor 042", passwordHash: "scrypt$1ab8c1a7bdfe60b0899bf37eb18931c8$06895748582c54fa57411b0ae4dfdc32ea83633108a75f662f39452070b482080d23824aded13f9c125635fa3518e2c7b40742957cd1dfa71293462ac7f91f3b", role: "employee" },
  { employeeId: "CX-ADV043", name: "Advisor 043", passwordHash: "scrypt$c947bdcc8f48c4f7956a72ba0a82caac$16aba6f26061208e751ba99e414d45cd8ae7eff4ec02c7a31c4ee2e7443f46ebe1f622cb6f349f60adaac85f9badfd4eaf85712cb314726ecedf22ae3795ed44", role: "employee" },
  { employeeId: "CX-ADV044", name: "Advisor 044", passwordHash: "scrypt$2ad916a3b50ed4adb053f961f3f3942e$2eb1328bec9f287edebe4add9d77d6f7461b61af40261e85968fe015e585d7e43435d46224d3eee7f3104b47aaa75cb1f713418ea616c5a0ecf9dc8fa5b55b19", role: "employee" },
  { employeeId: "CX-ADV045", name: "Advisor 045", passwordHash: "scrypt$c8d55eaf8e3380a4b42aa31c6e2ca268$05ba7be8b544bfc4b23244b8d1ef59107d34a7c35f5f486e0d8754f2b4e033a3f27a8e93fcc9ea9713c31599cb3d774a7d40b31110ba542714e45cd723ac947c", role: "employee" },
  { employeeId: "CX-ADV046", name: "Advisor 046", passwordHash: "scrypt$81fc9039ea7979fae245eca61aad61b5$857323c42148d7754571cc551be641c4bb17cb0e49ff381172f66c6915f62e999f6287b604b93e8d3132aeec12b24053d349c9197ebf5ca18b81707f0c775bbd", role: "employee" },
  { employeeId: "CX-ADV047", name: "Advisor 047", passwordHash: "scrypt$0d1f820f2037a4f276b0a27452343a54$dbea0e2a9a8e537de058907b95a1f50107c9d290e27bc93c3b3141b7e0661b7c0547557d2db356515e85654c4a76e8e819288414ac37c0002bf388625ae37f1b", role: "employee" },
  { employeeId: "CX-ADV048", name: "Advisor 048", passwordHash: "scrypt$e4b5140048c06bc82108a6b973f82f9e$671eab378090bd9aaeda81ce7e3b76fb53bd1a121b01910f233abbbb6050dee47e679b5026aa9f99b914e743c9edd000144fca0cc9110f534aa87c457f9daae7", role: "employee" },
  { employeeId: "CX-ADV049", name: "Advisor 049", passwordHash: "scrypt$2605104ef2104c640d79b3315c861113$ae2a4e3a3e5d4e217980219edf66d65c893228c016c7bcb5b789bc0026e8c5a83e184c091fed3952ba736ceba2961fc61e73e14e1018b6aef0745b9a9fd28d94", role: "employee" },
  { employeeId: "CX-ADV050", name: "Advisor 050", passwordHash: "scrypt$7caa5476c96df564c50e0ac4ac74572a$21eee9283cad6a7c6a49f4bcc377d44456930ef2bcb127540eaa37cefb33587010de127302cf6c2fcc3f94ee94bccb3287510605d6d8241d787f9287cc513df0", role: "employee" },
  { employeeId: "CX-ADV051", name: "Advisor 051", passwordHash: "scrypt$fb83d1a4c13e8c0ef8b0a6eddf46e67d$d5152bb713965bfa99347733ec27c291cfae9ba606fa856bcbcac48ffcc6900faee6568e699d9b685df8a3c44742e4ee52c5eb51242582a09f935c1a44b79c8f", role: "employee" },
  { employeeId: "CX-ADV052", name: "Advisor 052", passwordHash: "scrypt$d112b694ad8bdbbc39bf5d1a904ffada$a4d34ba850cf32eba81e7bc1eac43699e302a4ae0fa2e49bd7b16466eb861ed2605bb5c138d79fd318ef508b29117050a879473a440389acdaac8bce09b7022d", role: "employee" },
  { employeeId: "CX-ADV053", name: "Advisor 053", passwordHash: "scrypt$7ce9cbf1f60405b53b303cc5e0f05e7b$5c6d5034b2b30bf9b5b2e5678f5f47fc298b4f20c24fd959b8af52055abdda6e82e802fbd8881d83029876ea13dbce002577f8042ed415f92f5b47d5a6bdad86", role: "employee" },
  { employeeId: "CX-ADV054", name: "Advisor 054", passwordHash: "scrypt$c9b586c00aa45afe9d5f4a4e76e6d1a1$9c588bc16cc465febd3cb02787bfdc782e5ac2ec38a27dfc8767afec757daec1ca3a37e5bcb90b4a414733070a5517a1b7a1bed035945b6dc4eb43df9d5e34e1", role: "employee" },
  { employeeId: "CX-ADV055", name: "Advisor 055", passwordHash: "scrypt$afeb29fcb9b535f831973f84a969049b$e5625d3503e094f643ea2322eaf8a81fbac9a8233e1c59c04e812b0d40c5139096ca5a8e95f7fd3bd7ee728f35b6e2c120f212c896f58c502d92a00e38b3e9c2", role: "employee" },
  { employeeId: "CX-ADV056", name: "Advisor 056", passwordHash: "scrypt$263f97f0a04a86999707b2ae75257223$2d8f23d57abe0124676c0e649200ae905cc702252801cb68a2dc75cce5356777fa6705e55c1d468be36c280a4ded67370885917eb6587bf9b6623f995c7311f6", role: "employee" },
  { employeeId: "CX-ADV057", name: "Advisor 057", passwordHash: "scrypt$7dd4e0088e35ee1cbdb91fb09c1333b2$393f0c545d745e0b701d5534400c0d6e37f16aefc6e537e30a112511e4010bd60c5185cc793a84256b989e175ea4b5e20941cf9529f69649c1a55f418406b028", role: "employee" },
  { employeeId: "CX-ADV058", name: "Advisor 058", passwordHash: "scrypt$6834e3362050abcedbc15cb9aceb3ece$013889b1694350e4f93f57dd5bfca9ffb42b0a92b24e47997dce92d998e2649c2a33dbbfde586b0c570d51b613c51a50cbb98efa8cd09df718a607816f1fffba", role: "employee" },
  { employeeId: "CX-ADV059", name: "Advisor 059", passwordHash: "scrypt$d097f15f8b721e1f9f1bdcb21a3f0d79$c4ce30c0dbc8823c78943e258bdea0db9d50cba1da3a3a51b1108223d7df38323bc3a7b0150476a5ecf44f7559606b73ad24f61cb22469374304f99322fa6900", role: "employee" },
  { employeeId: "CX-ADV060", name: "Advisor 060", passwordHash: "scrypt$fcb30599cdfb3f46428406f97813b0d6$0db2e719145fe7e43a2181086e4d3cc318c0d7a6889d863340264211b80ad01fcddaf1b474a8c8ced2a6cb690458ddc680f89418afbcef405800191653a28089", role: "employee" },
  { employeeId: "CX-ADV061", name: "Advisor 061", passwordHash: "scrypt$dcf97006e2339b5b3142000671c56638$f720d541a49190275e7ccb7e5f0399f9fcf7e27b72a0fd3e2ca6df281d3c20ea5d09b22204224f608b1c809199b8302477d02694e1b110017edfc0c12b463ef8", role: "employee" },
  { employeeId: "CX-ADV062", name: "Advisor 062", passwordHash: "scrypt$6e20618646253ac59481ed8bdaffa0f5$afb97358ed621b2e2960f0ec45df3e8799b84510084cf40823f7ec6aa59b7bcf93ee205689772ae7259cc78cd09477b2a9d3c0a7cb8661cb01d5192aa46277bb", role: "employee" },
  { employeeId: "CX-ADV063", name: "Advisor 063", passwordHash: "scrypt$431d7858cfd96f5385e7584786fbe202$1bfdb6874dc3fda265670133b5170742c2b3f5a4d8ff01de1ce8efb42415e135cb847f3f132ffd5c209d76e593716c37c0d8ec36f0f2997c913d03098dfcb0fd", role: "employee" },
  { employeeId: "CX-ADV064", name: "Advisor 064", passwordHash: "scrypt$da89806b475522b9702f7e5607883604$2666ed0fff8dd894154cfe1b05dfb06de9752a81b2375a9ac44ac970804d0c3da8bf08f77cbae515e3b3bf25d87caf52d4fc30648853b9d9e264c8bb6385b8f6", role: "employee" },
  { employeeId: "CX-ADV065", name: "Advisor 065", passwordHash: "scrypt$47577c5a5e9c0ea8b281ef1309603f3c$69249cf440e9f55829a7d1f1b0aa110d41fc95a71a9e4aa32efecbc8e3f0c7cff42e0340ca50387e1f4b07e296b8b2ecbb814ebe3ff6371e24bf6742f6e46a68", role: "employee" },
  { employeeId: "CX-ADV066", name: "Advisor 066", passwordHash: "scrypt$b9b09752af673127873bb63c31bc6fb9$eee904ce97a2a208647605bf33fd6a14394d74372eec553b7f5626f8de16d5d9763bbe32148897183526f08a48085a0d45b95be257f5b84951aa45ba069ba9a4", role: "employee" },
  { employeeId: "CX-ADV067", name: "Advisor 067", passwordHash: "scrypt$0c227098121a557c6244ff7d1fb3106b$4a0175e0813032f303900fe22a3db0b97e23380c72a6b4d3f5127e0b8b886a14068758bdab09bfd76445ffd3db0a99e2560d32ba4912e83ce8845630fb628a98", role: "employee" },
  { employeeId: "CX-ADV068", name: "Advisor 068", passwordHash: "scrypt$95867efd1d00d6e89bb3d1f688cafdbb$c4cf3c51cc24d1912cc873f1219171828b9b3bd7f367511bb368e83f63bb095660e798d910249bf3f2cdc5039131080f7a7e5d4cbaf95da722105d6c9c7a8c19", role: "employee" },
  { employeeId: "CX-ADV069", name: "Advisor 069", passwordHash: "scrypt$c6c351f08de19d3b7cf68995d7af1734$333067937d98190f5e9363df15e5e9226f7fe11fb124f2da47234fb679f1ccd0232707760aed1fb82439ea3635101701b3736f9410ae204454c8154f9ba41196", role: "employee" },
  { employeeId: "CX-ADV070", name: "Advisor 070", passwordHash: "scrypt$9b8c8fc83ad72ef1f7680851bc960586$5f0992e142da5e5ea21e4b1af0b9ac88efe835bf9ec9224d3c3b2c3d62f9c17de0570467b40d63ff7e7c8c6f941cb467cc5b38c23f6b548e9f73627148da4bfe", role: "employee" },
  { employeeId: "CX-ADV071", name: "Advisor 071", passwordHash: "scrypt$dbcd8e22a6db7723f3943f6c00f1dac6$36b8b963f92d3f942fd857bb0b548bdd88d823de02a27099ec724070bb640762d97239e3753ada1bb6c49ea978ee9d8972b9b0fbcbba7c90bbe15c12e5fd55c3", role: "employee" },
  { employeeId: "CX-ADV072", name: "Advisor 072", passwordHash: "scrypt$c00ea23d6e8d8a2446503cb0d68ea8b3$975b1f23aab3a74d1bf0a985896d33f35a564893c7b50632539c57a07efdfd13bdf9fd95c922dea6193b9cb1bd1faa49e421fea7418d5d7a0add80bbe80e0093", role: "employee" },
  { employeeId: "CX-ADV073", name: "Advisor 073", passwordHash: "scrypt$dfa31e5135b876965291953ed84c368c$d3fdd4f75c8fedc74506a8d1b2f39d88e01314a8f194a001642769e44e12ee63f467dfe91f53acc6e71771ad02121ef142095d8ca9a155dcc132329c8e80c031", role: "employee" },
  { employeeId: "CX-ADV074", name: "Advisor 074", passwordHash: "scrypt$89d5d23c3d398112cbf7d5e95dea661c$f20b0248c3f8fdcc4006e9d302be57d34f6a6dbf9e3fdf847c6f8c95910ec58ce9c4ed120b5bca6437f5ab667d0026cef2723abac6ca30a1f6b2a299a779b8a3", role: "employee" },
  { employeeId: "CX-ADV075", name: "Advisor 075", passwordHash: "scrypt$7166780b8e737a34f482c24c67518820$06e585955cfa0ed85dbd271114c75e1020fd8f28cf7d8468ddc2eb778e0605481bdb7e9113bf2219d0311d5ab07c5ef79cfed8ab7d3aa87df883f85611c23448", role: "employee" },
  { employeeId: "CX-ADV076", name: "Advisor 076", passwordHash: "scrypt$69d09636c79d527ab3c61bf4dbd44197$358c86d014a01c1b018fae0f7e88c26d7a924339ca77128214c59b781586280a81a94e99747279bb3ec84e7ed10c21c16106478a294d636c3e2c6c4c4b7e6f8a", role: "employee" },
  { employeeId: "CX-ADV077", name: "Advisor 077", passwordHash: "scrypt$68444e58d0f0c98d0e87adfe35b67809$aca3f088f0b667fb77f017ce268aa7f894bdd63d3f8067becc9c7b9ad1cd3328d4ac2f7fd4e55cd9dfdaba1aebb3a667919412492d7def9e874fb9be5560a833", role: "employee" },
  { employeeId: "CX-ADV078", name: "Advisor 078", passwordHash: "scrypt$a79f59a741b6812cfd4c0446a2b7c6fb$d248413217fcf5105e5ceaee15ec356acc10fe48421013428f461a4990809c6311e25306d5f9c21f395fe922a1ab521ef6d1f3539e787b3c1eea4ad6450aaa7f", role: "employee" },
  { employeeId: "CX-ADV079", name: "Advisor 079", passwordHash: "scrypt$9393923f2de5e63a758fae2288441ebf$cf044e9c48c9bf30c8f7acbf7c82c420e74d0014ff3500a97912409d0c6195c1552e54cc37466864dd24c139130623a8ab3f89989406798af122f4a0fa673787", role: "employee" },
  { employeeId: "CX-ADV080", name: "Advisor 080", passwordHash: "scrypt$e0272c4b7b93a6581baf6e6d79d709d1$22f857918e98c3c22b6053a9c8fdf7d5bc6ec316cc54cf08abaa203a5cc9a8e0742af6a5c33ae4c63aa160d8de2f92f4d609c0ddac769e25f4841b6814a8b746", role: "employee" },
  { employeeId: "CX-ADV081", name: "Advisor 081", passwordHash: "scrypt$b4d95cb2571672421ff3a8772975db89$538ee29728ddcbc56a4e85ff3066e28e2f369983379ee13ede60d4a3caea15a67b6249b1e88614108bea00044b6debac8f95b9d742b9af91537e1635c2513868", role: "employee" },
  { employeeId: "CX-ADV082", name: "Advisor 082", passwordHash: "scrypt$a7805b5c9ffcaac03f21bb93484a5da7$87600c1ae59e08b2caf9ecd15a06f098f1e8f1b175210e19eccd92b5f84c52b91abd4937455c49b5b37a2f2ee5697925637aeb042542de5b38c1e177f1a8c9b7", role: "employee" },
  { employeeId: "CX-ADV083", name: "Advisor 083", passwordHash: "scrypt$f077666228ed9e70bc4a21b0f4482aa7$97053741ad010c2b480c17d7e426461cf538c7dd677498bc7722d4fdf017204315cd95baeb0a7c8f6d51bbb28296d7b87b5b8a65aab9e8b4b332b7e5926b7d71", role: "employee" },
  { employeeId: "CX-ADV084", name: "Advisor 084", passwordHash: "scrypt$cdf9b3d6087520e2eeb89c9e7d8f7e59$9691290601b478fbdea38907dfb1e447a509c2396c9a585008cfb4093379a513a3519b8e32790b929b278b41af817594afb1d55073b0fe2545fb0ec4683b7a26", role: "employee" },
  { employeeId: "CX-ADV085", name: "Advisor 085", passwordHash: "scrypt$d19ca2171e94086d690d6c1f7ae5ef05$8dcd23e42f57dca37a57104f48d790b405467fd5ec91022931af0825d92c86ff0b305ab7d71c60837d8d390a23130f65659fdd168bba2f45b95f4bcf6466bedd", role: "employee" },
  { employeeId: "CX-ADV086", name: "Advisor 086", passwordHash: "scrypt$7e03f4993cda22a80e7b8c9cd4a0d358$6699310b58f000974cc7b4ab040deeeb3f4758dad08af454b699ae2a2a7d5a188b6f44830e73f221026071fda8813e13bae94297bd4b1315ea6e6a59eb02f977", role: "employee" },
  { employeeId: "CX-ADV087", name: "Advisor 087", passwordHash: "scrypt$7d8ca66787fa745259167bc6113fc6b3$24b330927affce653c77a333ab399e87c02d96380fd7a19c342dd1fef05921d5ee19976d452a7d831f07005f85557200f4d693b2e91719c2f42ff43d0a1a6f42", role: "employee" },
  { employeeId: "CX-ADV088", name: "Advisor 088", passwordHash: "scrypt$bdd1b065eced4d24585717b9174ea47f$b16e27176095fffc2a1d7af522cf8d0c087afb1e04fc84ca887717aa0253408ffe8c02d0cee60c53eb177b8b93b40727164d08478ee67e1c381257e5a783371f", role: "employee" },
  { employeeId: "CX-ADV089", name: "Advisor 089", passwordHash: "scrypt$dc5b753f26ab99c8f2601428793a7599$67552a31dc27d92de2e63ce56accbc6b94cd62758eee1961a6b31b7a259bd9ac6c818c7ac06af14174a7e262e7fa16fbc385c0e907d30ff964e5d9f5ae51b4ce", role: "employee" },
  { employeeId: "CX-ADV090", name: "Advisor 090", passwordHash: "scrypt$aeab37d4f5dc06a6d3c1bf62e795e233$0093113cdb93bfb28bc43eeadd892b8211631a47f5e0340d74278130688c427ee77ed3b12c226679f3bcfe213d76c4f02bfa64b06f32f43545490e6963da18e7", role: "employee" },
  { employeeId: "CX-ADV091", name: "Advisor 091", passwordHash: "scrypt$6cf1b72064b04a1c2d89b654533d90d0$66383725a5e2981067ef8b26709d70c96512df3d5fa43a5563d1f4abe04bd081d09e466e3be6a12b232e0dcd6b7aa9fd551a6e30bb0dbfd66b9815b2261af5f1", role: "employee" },
  { employeeId: "CX-ADV092", name: "Advisor 092", passwordHash: "scrypt$792af2cbbeb78e2ae48ba8538e41f33c$11cca63d5382c7281d494964de2647194ab7d07bf9d936bbb4daf554ec594196faae8fbfd187c74290122391cb49aa9bde91246c688c3f3a415db48779a7b8b0", role: "employee" },
  { employeeId: "CX-ADV093", name: "Advisor 093", passwordHash: "scrypt$07c9754a6adf1ddc15cffd8665f8f317$04b78037dca8b1594ccf53609d0686909779e0e8a8ea5e93e73597e71560576d962f9e7b440d730f99832f95bf350c1848e54633a9d7f8298933d00f82ba134f", role: "employee" },
  { employeeId: "CX-ADV094", name: "Advisor 094", passwordHash: "scrypt$5440e4133f5d4951dfb0defdd384c81b$eb82a47cb3c20d114bee5549523cbb154c6a0fe9fd9a3ba9a86bb9e92b647e406254f7ce479901a2732ef172e1ed0e43adb55e481c00d884adcaa9f502710d2e", role: "employee" },
  { employeeId: "CX-ADV095", name: "Advisor 095", passwordHash: "scrypt$8c26f1291c28726d141d7754dcc56df7$663ea0b0fdc31e1a6edc0656313b15650c3c04fcc37443e4788cd3d470f0f37e36ce37de4babba78122b3262932a529236eb36e4fd92aea63eacc4916d6eb0aa", role: "employee" },
  { employeeId: "CX-ADV096", name: "Advisor 096", passwordHash: "scrypt$a9dbcee413ecbbdd21d6dc514a8d7e37$81ef865db6c50f65a8553215ce970dab3ae24a609c1f6ae6ccc840477869048970253e6b83282554f53177c6393c7b75e51b7c85e58a14edd5dde5914915d332", role: "employee" },
  { employeeId: "CX-ADV097", name: "Advisor 097", passwordHash: "scrypt$e1a8618fd775130004d50119a2e61f5c$ad02edbf1ef2b99583648023227fda34ba13460ce33298bb0ad88518ca52e1d1f09a4acd53ae87e658921f598b8c048a2743a857510db8428b9d64138cd57c20", role: "employee" },
  { employeeId: "CX-ADV098", name: "Advisor 098", passwordHash: "scrypt$cb7f668c298f5245964fe5574501d72a$de57d682556ef38dff7ce0bd6030316c05bc0e955c107c910a124a97c38e8f60cfc25df34dd89cead0c66ed4d94be4d1659b532b1601d7f4a30c35db043ec192", role: "employee" },
  { employeeId: "CX-ADV099", name: "Advisor 099", passwordHash: "scrypt$ac4717943fbc9e7fff385049e57c66a7$b14f4416c1c08cb28d6cf391106a74e15914120fc3fb184e01ad85076f07ea63ff774417808050ce2c206c5503367b3635880d4c310636cef6e2349cf8758323", role: "employee" },
  { employeeId: "CX-ADV100", name: "Advisor 100", passwordHash: "scrypt$d5908ee8ddc92995f1d5429400671069$4d0372d00c046606e6c47b4e7e81215952e1758ca4074fe1231cfc21a3f5b14f431ed5e50dadc30f930f9cbf5e8b20031b22e948a76dd54f8c971704761fb3c9", role: "employee" },
];

export async function ensureBulkAccounts(): Promise<number> {
  const joiningDate = new Date().toISOString().slice(0, 10);
  let created = 0;

  for (const credential of BULK_CREDENTIALS) {
    const [existing] = await db
      .select({ id: employeesTable.id })
      .from(employeesTable)
      .where(eq(employeesTable.employeeId, credential.employeeId))
      .limit(1);

    if (existing) continue;

    const inserted = await db
      .insert(employeesTable)
      .values({
        employeeId: credential.employeeId,
        name: credential.name,
        email: `${credential.employeeId.toLowerCase()}@snapdeal.local`,
        phone: "0000000000",
        joiningDate,
        role: credential.role,
        passwordHash: credential.passwordHash,
      })
      .onConflictDoNothing()
      .returning({ id: employeesTable.id });

    if (inserted.length > 0) created += 1;
  }

  return created;
}