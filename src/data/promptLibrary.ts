import { PromptItem, TerrainPreset } from '../types';

export const TERRAIN_PRESETS: TerrainPreset[] = [
  {
    id: 'sunny-smooth-skyway',
    name: 'Alpine Sunny Flow Trail (Langit Cerah & Jalur Mulus)',
    nameId: 'Langit Cerah & Jalur Turunan Mulus 6.000m',
    description: 'Langit biru cerah bermandikan sinar matahari hangat, jalur turunan aspal flow singletrack mulus tanpa guncangan kasar, meluncur santai namun berkecepatan tinggi menembus kanopi hutan pinus hingga garis finish di lembah.',
    elevationDrop: 6000,
    steepnessGrade: 32,
    roughness: 0.28,
    topographyColor: '#334155',
    wireframeColor: '#38bdf8',
    fogColor: 0x7dd3fc,
    ambientLightColor: 0xbae6fd,
    sunColor: 0xffffff,
    skyColor: 'from-sky-400 via-sky-200 to-sky-100',
  },
  {
    id: 'mega-descent-forest',
    name: '6,000m Peak-to-Valley Forest Mega Descent',
    nameId: 'Puncak 6.000 mdpl Menembus Hutan Lebat Hingga Finish',
    description: 'Turunan epik vertikal 6.000 meter dari puncak tebing alpen es, menerobos kanopi hutan pinus raksasa dan kabut lumut tebal, meliuk di atas karpet akar basah hingga melintasi gerbang finish di lembah bawah.',
    elevationDrop: 6000,
    steepnessGrade: 46,
    roughness: 0.88,
    topographyColor: '#1c2826',
    wireframeColor: '#22c55e',
    fogColor: 0x0a1612,
    ambientLightColor: 0x166534,
    sunColor: 0xfef08a,
    skyColor: 'from-emerald-950/50 via-slate-900 to-black',
  },
  {
    id: 'alpine-ridge',
    name: 'Alpine Knife-Edge Ridge',
    nameId: 'Punggung Bukit Tajam Alpen',
    description: 'Craggy rocky mountain peaks with vertical drop-offs on both sides, pine trees in distant valleys, and loose shale scree.',
    elevationDrop: 1420,
    steepnessGrade: 38,
    roughness: 0.85,
    topographyColor: '#334155',
    wireframeColor: '#38bdf8',
    fogColor: 0x0f172a,
    ambientLightColor: 0x64748b,
    sunColor: 0xffedd5,
    skyColor: 'from-amber-900/30 via-slate-900 to-slate-950',
  },
  {
    id: 'red-bull-rampage',
    name: 'Red Bull Rampage Canyon (Utah Sandstone)',
    nameId: 'Ngarai Batu Pasir Merah Utah',
    description: 'Eroded red sandstone hoodoos, 50-foot natural drop gaps, vertical dust plumes, and ultra-high-friction sandstone.',
    elevationDrop: 850,
    steepnessGrade: 52,
    roughness: 0.95,
    topographyColor: '#7c2d12',
    wireframeColor: '#fb923c',
    fogColor: 0x27140f,
    ambientLightColor: 0x9a3412,
    sunColor: 0xffedd5,
    skyColor: 'from-orange-950/40 via-neutral-900 to-black',
  },
  {
    id: 'merapi-scree',
    name: 'Mount Merapi Volcanic Scree Downhill',
    nameId: 'Lereng Pasir Vulkanik Merapi',
    description: 'Dark volcanic gravel and basalt scree, high-speed surf-sliding down active volcano ridges, sulfur steam vents.',
    elevationDrop: 1100,
    steepnessGrade: 45,
    roughness: 0.7,
    topographyColor: '#18181b',
    wireframeColor: '#ef4444',
    fogColor: 0x18181b,
    ambientLightColor: 0x3f3f46,
    sunColor: 0xfca5a5,
    skyColor: 'from-red-950/30 via-zinc-900 to-black',
  },
  {
    id: 'whistler-rainforest',
    name: 'Whistler Deep Pine Rainforest',
    nameId: 'Hutan Pinus Lembab Pasifik',
    description: 'Wet mossy roots, high-banked wooden berms, misty canopy with volumetric God rays, and slick dark loam soil.',
    elevationDrop: 1250,
    steepnessGrade: 34,
    roughness: 0.75,
    topographyColor: '#14532d',
    wireframeColor: '#4ade80',
    fogColor: 0x064e3b,
    ambientLightColor: 0x15803d,
    sunColor: 0xfef08a,
    skyColor: 'from-emerald-950/40 via-stone-900 to-slate-950',
  },
];

export const PROMPT_LIBRARY: PromptItem[] = [
  {
    id: 'ar-spatial-lgb-descent',
    title: 'Augmented Reality (AR) Downhill POV: Real-World Passthrough + .LGB 3D Mesh + Cloud Firestore Telemetry',
    titleId: 'Skrip Prompt Gabungan AR (Augmented Reality) Spasial, Aset Model 3D .LGB, dan Sinkronisasi Cloud Firestore',
    category: 'ar-spatial-lgb',
    targetPlatform: 'Apple Vision Pro / Meta Quest 3 Passthrough / WebXR AR / Android ARCore / Cloud Firestore',
    aspectRatio: 'Spatial Video 1:1 & 16:9 Passthrough / WebXR Immersive-AR 90fps',
    cameraPerspective: 'AR First-Person Passthrough (Real-World Room/Tabletop with Virtual .LGB Bicycle & Topography)',
    speedRating: '85 km/h Supersonic Kinetic Motion with Real-World Hit-Test Anchors',
    topographyType: '6,000m Virtual Elevation Mesh anchored to Physical Surface via WebXR AR',
    promptTextEn: `Immersive Augmented Reality (AR) spatial first-person perspective video seamlessly compositing a hyper-realistic 3D downhill mountain bike descent into the viewer's physical real-world environment (Apple Vision Pro & Meta Quest 3 passthrough video standard, 4K per eye 90fps, WebXR compliant).

The foreground features a precision-engineered 3D binary model asset "player_downhill_redbull_pro.lgb" (glTF 2.0 Binary compliant, 38,450 triangles, PBR metallic-roughness materials). Matte black carbon fiber handlebars, titanium stem, and hydraulic levers are locked to the user's hand tracking coordinates with sub-millimeter anchor precision, casting dynamic contact shadows onto the real-world physical floor.

In the midground, an extreme 6,000m downhill alpine spline track seamlessly projects outward through real-world physical walls via depth-map occlusion. AI rival cyclist "npc_scree_rival_chaser.lgb" (24,200 triangles LOD rig) hurtles ahead along the flow trail, throwing volumetric dust roost that realistically collides with and settles on physical furniture.

Real-time telemetry HUD floats in holographic neon cyan and amber, synchronized live with Google Cloud Firestore (path: /rides/session-telemetry): 85 km/h speedometer, 6,000m descent progress radar, and adrenaline boost gauge. Environmental lighting estimation dynamically matches ambient physical room lux and color temperature (5600K daylight to 2800K indoor tungsten). Binaural 3D spatial audio with HRTF positioning.`,
    promptTextId: `[PROMPT GABUNGAN AUGMENTED REALITY (AR) SPASIAL, MODEL .LGB & CLOUD FIRESTORE]:
Video spasial Mixed Reality / Augmented Reality (AR) fotorealistis sudut pandang orang pertama (POV) yang memadukan balapan sepeda gunung downhill 3D secara imersif ke dalam lingkungan fisik dunia nyata (Passthrough video latensi rendah Apple Vision Pro / Meta Quest 3, resolusi 4K per mata, 90fps, standar WebXR).

INTEGRASI ASET MODEL 3D BINER (.LGB):
- Aset Pembalap Utama: "player_downhill_redbull_pro.lgb" (Format biner glTF 2.0 compliant, 38,450 poligon segitiga, 24 sendi tulang skeletal, material PBR tekstur karbon matte).
- Aset Rival AI Tandem: "npc_scree_rival_chaser.lgb" (Rig AI-LOD 24,200 poligon, mengejar dan menyalip di lintasan).
- Ikatan Kemudi Fisik: Stang sepeda karbon dan tuas rem hidrolik terkunci presisi pada koordinat pelacakan tangan 6DoF pengguna dengan akurasi sub-milimeter.

KOMPOSISI LINGKUNGAN AR & PERMUKAAN DUNIA NYATA:
- Pelacakan Bidang: Terikat ke permukaan lantai ruangan / karpet fisik via WebXR Hit-Test.
- Bayangan Kontak: Proyeksi bayangan kontak dinamis lembut (contact shadow) langsung ke lantai nyata.
- Oklusi Kedalaman: Oklusi mesh kedalaman ruangan: jalur turunan dan sepeda rival menghilang secara realistis di balik furnitur, sofa, dan pintu fisik.
- Estimasi Pencahayaan: Estimasi pencahayaan ruangan otomatis menyesuaikan lux dan suhu warna lampu ruangan fisik.

SINKRONISASI REAL-TIME GOOGLE CLOUD FIRESTORE:
- Endpoint Database: Koleksi Google Cloud Firestore "/rides/{rideId}" dan "/prompts/{promptId}".
- Aliran Telemetri Langsung: HUD holografik melayang di kedalaman 1.2m menampilkan kecepatan 85 km/jam, progres turunan 6.000m, beban G-Force (1.85G), dan posisi balap (#1 dari 6) tersinkronisasi live.
- Persistensi Cloud: Rekor skor, trik freestyle, dan skrip prompt tersimpan permanen di Firestore database "ai-studio-vrdownhillmtb3dt-781b5154-f49e-456e-9281-dfafa8c1de26".

TATA SUARA & KINETIKA:
- Audio Spasial 3D Binaural dengan fungsi HRTF, desing tapak ban di jalur, dan pantulan gema akustik ruangan nyata.
- Gerak kamera stabil tanpa getaran kasar, kecepatan kinetik mulus pada 60-90 FPS.`,
    negativePrompt: 'misaligned AR drift, floating unanchored mesh, harsh clipping, flat lighting without ambient occlusion, missing shadows, low-poly artifacts, latency jitter',
    technicalParameters: {
      lens: 'Dual Passthrough Low-Latency RGB Sensors, 110° Spatial FOV',
      fps: '90 fps Ultra-Fluid Spatial WebXR Frame Rate',
      fov: '110° Passthrough Horizon with Dynamic Velocity Tunneling',
      lighting: 'Real-Time AR Lighting Estimation (Real-World Ambient Lux + Directional Sun Shadow Occlusion)',
      motionSpeed: '85 km/h Physical-to-Virtual Synchronized Velocity',
      audioDesign: 'Binaural 3D Spatial Audio with Room Acoustic Reverberation (HRTF)',
      topographyFeatures: '6,000m Spline Mesh anchored via WebXR Hit-Test & Firestore Telemetry Sync',
    },
    keyMoments: [
      {
        timestamp: '00:00 - 00:02',
        title: 'Deteksi Bidang Fisik & Penempatan Aset .LGB',
        visualAction: 'Kamera AR memindai permukaan lantai/meja fisik nyata, memunculkan stang sepeda .LGB dan gerbang start 6.000m holografik.',
        audioCue: 'Chime inisialisasi spasial WebXR dan desis hembusan angin binaural.',
      },
      {
        timestamp: '00:02 - 00:06',
        title: 'Akselerasi Meluncur & Sinkronisasi Telemetri Cloud Firestore',
        visualAction: 'Sepeda melesat 85 km/jam menembus dinding ruangan nyata; HUD telemetri memperbarui kecepatan dan ketinggian langsung ke Firestore database.',
        audioCue: 'Deru hub roda Chris King dan desing angin kencang berpadu akustik ruangan.',
      },
      {
        timestamp: '00:06 - 00:10',
        title: 'Duel Rival AI .LGB & Oklusi Dunia Nyata',
        visualAction: 'Rival "npc_scree_rival_chaser.lgb" menyalip di tikungan berm, cipratan kerikil memantul di permukaan lantai fisik.',
        audioCue: 'Suara gesekan ban aspal tajam dan decitan rem hidrolik 3D.',
      },
    ],
  },
  {
    id: 'vr-sunny-smooth-flow-6000m',
    title: 'Sunny Sky & Buttery-Smooth Flow Trail 6,000m POV (VR 8K)',
    titleId: 'Skrip VR POV Langit Cerah & Jalur Turunan Mulus 6.000m',
    category: 'vr-headset',
    targetPlatform: 'Meta Quest 3 / Apple Vision Pro / OpenXR 8K VR / Sora & Veo',
    aspectRatio: 'VR 180° SBS Stereoscopic / 16:9 Cinema 8K 60fps',
    cameraPerspective: 'POV Chest Gimbal + Gyro Cam (Carbon Handlebars, Sunny Blue Sky, Smooth Flow Trail)',
    speedRating: 'High-Speed Smooth Gliding (70 - 90 km/h)',
    topographyType: '6,000m Alpine-to-Valley Smooth Flow Berms with Clear Azure Sky',
    promptTextEn: `Breathtaking high-speed downhill mountain bike POV filmed in crystal-clear sunny daytime under a brilliant azure blue alpine sky (8K stereoscopic VR 180, 60fps). 

The ride descends along an impeccably smooth, manicured alpine flow trail and paved singletrack winding downwards from 6,000 meters altitude. In the lower third of the frame, matte black carbon fiber handlebars and gold-anodized brake levers are visible, with rider's gloved hands holding a steady, relaxed grip as the bicycle glides like a bullet on rails.

Vivid clear weather atmosphere: radiant natural sunlight bathes the panoramic alpine scenery, casting crisp warm highlights across distant snow-capped peaks and deep emerald pine valleys below with zero haze or gloom. The downhill trail surface is perfectly smooth and banked, with velvety high-speed berms allowing the rider to carve effortlessly through switchbacks at 80 km/h without harsh bumps, rock chatter, or violent vibration.

As the descent approaches the lower mountain, the trail swoops smoothly through a towering pine and redwood forest bathed in sunbeams, culminating in a fast, straight sprint across the vibrant finish line arch at the valley floor (200m altitude).

Audio design: Pure, exhilarating laminar wind rush whistling softly past the helmet, silky smooth high-frequency tire hum on hard-packed smooth trail surface, and the crisp mechanical buzzing of the rear hub ratchet. Ultra-smooth gimbal stabilization, realistic 64mm IPD spatial depth.`,
    promptTextId: `POV sepeda gunung downhill berkecepatan tinggi yang memukau di bawah langit biru cerah bermandikan sinar matahari alami yang hangat dan jernih (resolusi 8K stereoskopis VR 180, 60fps).

Perjalanan meluncur menuruni jalur flow trail dan singletrack beraspal halus yang mulus tanpa guncangan kasar, membentang dari puncak gunung 6.000 mdpl. Di bagian depan tampak stang sepeda serat karbon hitam matte dan tuas rem berwarna emas, kedua tangan bersarung tangan memegang kemudi dengan stabil saat sepeda meluncur mulus seperti di atas rel.

Atmosfer cuaca cerah sempurna: langit biru laut (azure sky) tanpa awan mendung, pemandangan pegunungan alpen yang luas dan jernih hingga ke lembah hijau zamrud di kejauhan. Permukaan jalur turunan sangat mulus dengan tanggul berm melengkung halus, memungkinkan pengendara melakukan carving dan meluncur cepat pada 80 km/jam tanpa getaran kasar atau guncangan batu.

Memasuki bagian bawah gunung, jalur meliuk mulus menembus terowongan hutan pinus yang diterangi berkas cahaya matahari hangat, lalu melesat lurus melintasi gerbang finish di dasar lembah (ketinggian 200 mdpl).

Tata suara: Deru angin aerodinamis yang halus di ventilasi helm, desing putaran ban karet yang lembut di atas permukaan jalur mulus, dan bunyi deru hub roda ratchet yang renyah. Stabilisasi gimbal ultra-halus, kedalaman stereoskopis VR 64mm IPD fotorealistis.`,
    negativePrompt: 'dark overcast stormy sky, gloomy rain, bumpy jarring rocks, rough vibration, camera shake, blurry handlebars, low-res textures, stuttering framerate',
    technicalParameters: {
      lens: '12mm Ultra-Wide Cine Prime, Dual 180° Stereoscopic Fisheye',
      fps: '60 fps high-frame rate (buttery-smooth motion without stutter)',
      fov: '115° Dynamic FOV with smooth velocity expansion',
      lighting: 'Bright Sunny Daylight (5600K), Radiant Alpine Blue Sky, Warm Highlights',
      motionSpeed: 'Velvety smooth flow trail descent, zero harsh jitter, stabilized gimbal',
      audioDesign: 'Laminar wind whoosh, smooth tire humming on asphalt/hardpack, buzzing hub ratchet',
      topographyFeatures: '6,000m Elevation Model: Smooth banked berms -> Scenic alpine meadows -> Pine forest canopy -> Valley finish line',
    },
    keyMoments: [
      { timestamp: '00:00 - 00:08', title: 'Start Puncak Langit Cerah 6.000m', visualAction: 'Meluncur mulus dari puncak di bawah langit biru cerah yang jernih; pemandangan lembah membentang luas tanpa kabut gelap.', audioCue: 'Siulan angin sejuk yang jernih, deru hub roda berputar kencang.' },
      { timestamp: '00:09 - 00:16', title: 'Carving Tanggul Mulus Berkecepatan Tinggi', visualAction: 'Sepeda miring halus melibas tanggul berm mulus pada 80 km/jam tanpa guncangan batu, cahaya matahari berkilauan di stang karbon.', audioCue: 'Desing lembut ban karet meluncur mulus di aspal/tanah padat.' },
      { timestamp: '00:17 - 00:24', title: 'Terowongan Hutan Pinus Bersinar', visualAction: 'Meluncur tenang dan cepat menembus hutan pinus rindang dengan berkas sinar matahari cerah menembus kanopi.', audioCue: 'Gema desau angin di antara pohon pinus, deru halus rantai dan suspensi.' },
      { timestamp: '00:25 - 00:30', title: 'Sprint Garis Finish Lembah', visualAction: 'Meluncur mulus di trek lurus melintasi gerbang finish di dasar lembah dengan bendera berkibar cerah.', audioCue: 'Siulan angin akhir yang memuaskan dan sorak garis finish.' },
    ],
  },
  {
    id: 'vr-6000m-summit-to-forest',
    title: '6,000m Mega-Descent: Alpine Peak to Dense Pine Forest Finish',
    titleId: 'Turunan 6.000 mdpl: Puncak Alpen Menembus Hutan Lebat Hingga Finish',
    category: 'vr-headset',
    targetPlatform: 'Meta Quest 3 / Apple Vision Pro / OpenXR 8K VR',
    aspectRatio: 'VR 180° SBS Stereoscopic / 360° Spatial Video 8K 60fps',
    cameraPerspective: 'POV Chest Gimbal + Gyro Cam (Carbon Handlebars, Kashima Fork Stanchions, Forest Canopy)',
    speedRating: 'Supersonic to Forest Flow (88 km/h -> 65 km/h)',
    topographyType: '6,000m Alpine-to-Rainforest Biome Shift with Digital Elevation Model (DEM)',
    promptTextEn: `Extreme 6,000-meter vertical descent downhill mountain bike POV filmed in ultra-immersive stereoscopic 8K VR 180 (60fps). 

The ride begins at an altitude of 6,000m on a frozen, razor-sharp alpine scree ridge. As the rider drops in, carbon handlebars dive downwards and velocity rockets to 88 km/h over treacherous loose slate and jagged knife-edge precipices. 

At the mid-descent mark (4,000m altitude), the trail plunges violently through the alpine treeline into a dense, towering primeval pine and giant fir forest. The environment transforms dramatically: volumetric sunbeams filter through a thick green canopy, carpet of damp pine needles and wet mossy tree roots flash underneath the tires, high-banked wooden loam berms whip sideways at 70 km/h, and flying forest loam splatters across the camera lens. 

In the final 500 meters, the trail straightens into a high-speed forest tunnel chute leading directly toward a massive wooden-truss Finish Line Gantry arch draped in racing banners at the forest valley floor (finish line chequered flags fluttering, altitude 200m). 

Audio/Spatial immersion: Spatial audio transitioning from deafening high-altitude mountain wind howl into the hollow acoustics of the deep forest canopy, damp tire rubber squishing through wet loamy dirt, echoing brake squeals against massive tree trunks, heavy rider exhales, and crowd cheers echoing near the finish gate. 64mm IPD stereoscopic depth, zero latency.`,
    promptTextId: `POV sepeda gunung downhill turunan epik 6.000 mdpl yang direkam dalam format VR 180 stereoskopis imersif (resolusi 8K, 60fps).

Perjalanan dimulai dari puncak tebing alpen berbatu beku setinggi 6.000 mdpl. Saat pengendara meluncur turun, stang serat karbon menukik tajam dan kecepatan melonjak hingga 88 km/jam melintasi lereng batu lempeng lepas dan jurang sempit vertikal di kedua sisi.

Memasuki separuh perjalanan (ketinggian 4.000m - 3.000m), jalur sepeda menembus batas vegetasi (treeline) dan terjun bebas ke dalam hutan pinus raksasa dan kanopi pohon cemara yang sangat lebat dan berkabut. Atmosfer berubah drastis: berkas cahaya matahari keemasan (god-rays) menembus pepohonan tinggi, karpet jarum pinus basah dan jalinan akar pohon berlumut melesat di bawah roda, tikungan tanggul berm kayu meliuk cepat pada 70 km/jam, dan serpihan tanah hitam hutan berhamburan ke lensa kamera.

Pada 500 meter terakhir, rute melesat lurus di lorong terowongan hutan lebat menuju Gerbang Finish (Finish Line Gantry Arch) berbahan kayu raksasa berhiaskan bendera balap di dasar lembah hutan (ketinggian 200 mdpl).

Tata suara spasial: Audio spasial 3D bertransisi mulus dari deru angin badai puncak gunung yang memekakkan telinga menjadi gema akustik hutan lebat yang lembab, suara derit kompon ban basah mencakar tanah gembur hutan, decitan rem hidrolik bergema di antara batang pohon raksasa, nafas terengah pengendara, dan sorak penonton di garis finish. Kedalaman stereoskopis 64mm IPD fotorealistis.`,
    negativePrompt: 'flat lighting, dry desert without forest, missing finish line, slow speed, blurry handlebars, low-res textures, cartoon trees, 2D flat video',
    technicalParameters: {
      lens: 'Dual 180° Stereoscopic Fisheye, 8K 60fps ProRes RAW 4:2:2',
      fps: '60 fps high-frame rate (no motion strobing during forest whip)',
      fov: '120° Dynamic FOV (widening to 125° during forest tunnel descent)',
      lighting: 'Transition: Harsh Alpine Glare -> Volumetric Forest God Rays (3200K)',
      motionSpeed: 'High kinetic downhill velocity across 6,000m vertical drop',
      audioDesign: 'Binaural 3D Spatial Audio: Wind roar -> Deep forest canopy reverberation',
      topographyFeatures: '6,000m Continuous LiDAR Elevation DEM: Razor ridge -> Scree chute -> Dense pine forest singletrack -> Valley finish line',
    },
    keyMoments: [
      { timestamp: '00:00 - 00:08', title: 'Puncak Alpen 6.000m (Summit Drop-In)', visualAction: 'Meluncur dari bibir tebing salju alpen 6.000m; stang menukik 45 derajat, kecepatan melesat ke 85 km/jam.', audioCue: 'Deru angin kencang puncak gunung, derak batu lempeng pecah terinjak ban.' },
      { timestamp: '00:09 - 00:16', title: 'Terobosan Kanopi Hutan Pinus', visualAction: 'Plunge drastis menembus batas hutan lebat; pohon-pohon pinus raksasa dan kabut lumut mengelilingi jalur.', audioCue: 'Nada angin turun drastis, berganti desau dedaunan pinus dan gemersik serasah basah.' },
      { timestamp: '00:17 - 00:24', title: 'Drift Berm Akar Basah', visualAction: 'Sepeda meliuk di tikungan berm hutan melompati jalinan akar pohon basah dengan percikan tanah hutan.', audioCue: 'Decitan rem hidrolik basah, suara ban Maxxis menggigit tanah gembur.' },
      { timestamp: '00:25 - 00:30', title: 'Sprint Garis Finish Lembah', visualAction: 'Sepeda melesat kencang melintasi Gerbang Finish (Finish Arch) di dasar hutan lembah dengan sorak bendera berkibar.', audioCue: 'Dentang suspensi mendarat, siulan angin terowongan hutan dan sorak finish.' },
    ],
  },
  {
    id: 'vr-immersive-spatial',
    title: 'Stereoscopic 8K VR 180° / 360° Mountain Descent POV',
    titleId: 'Skrip VR 180° / 360° Stereoscopic Realitas Virtual 8K Meluncur Cepat',
    category: 'vr-headset',
    targetPlatform: 'Meta Quest 3 / Apple Vision Pro / VR Video 180',
    aspectRatio: 'VR 180° Side-by-Side (SBS) 8192x4096 60fps',
    cameraPerspective: 'GoPro Max 360° / Dual Fisheye VR POV (Chest-harness rig with rider carbon handlebars & hands visible)',
    speedRating: 'Extreme Downhill (65 - 85 km/h)',
    topographyType: '3D High-Altitude Alpine Ridge with 3D Contour Wireframe Depth Map',
    promptTextEn: `Extreme high-speed downhill mountain bike POV filmed in immersive stereoscopic VR 180 format (8K resolution, 60fps). Camera mounted on rider chest-harness with carbon fiber Renthal Fatbar handlebars and hydraulic brake levers visible in lower third, rider wearing worn leather Troy Lee gloves gripping tight. 

Plummeting at 75 km/h down a razor-sharp alpine knife-edge ridgeline with steep 800-meter drop-offs on both sides. Intense peripheral motion blur, violent micro-vibrations calibrated to suspension dampening (Fox 40 inverted fork absorbing rocky hits). Dust roost and airborne shale gravel violently spray toward the camera lens.

The 3D topography below features extreme elevation relief: razor crags, switchback berms carved into scree, and distant glacial valleys with volumetric haze. Low golden-hour sun creates dramatic long shadows and rim light glowing through rider dust trails. 

Audio/Spatial immersion: Binaural spatial audio with whistling wind roar that pitch-shifts with speed, heavy rhythmic rider breathing through full-face helmet, aggressive tire knobs tearing into loose shale, and metallic pinging of pebbles hitting the downtube. Realistic inter-pupillary depth (IPD 64mm), zero chromatic aberration, pristine optical clarity.`,
    promptTextId: `POV sepeda gunung downhill berkecepatan ekstrem yang direkam dalam format VR 180 stereoskopis imersif (resolusi 8K, 60fps). Kamera terpasang di harness dada pengendara, memperlihatkan stang sepeda serat karbon dan tuas rem hidrolik di sepertiga bawah layar, tangan bersarung sarung tangan kulit mencengkeram kuat.

Meluncur curam dengan kecepatan 75 km/jam menuruni punggungan tebing alpen yang sangat sempit dan bergerigi dengan jurang vertikal 800 meter di kanan dan kiri. Efek motion blur tepi sangat intens, getaran mikro suspensi Fox 40 yang menyerap benturan bebatuan tajam. Semburan debu kerikil dan batu lepas terlontar kuat ke arah lensa.

Topografi 3D di bawah menampilkan kontur ketinggian ekstrem: jurang terjal, tikungan tajam berm di lereng batu, serta lembah kabut di kejauhan dengan pencahayaan volumetrik. Matahari sore keemasan (golden hour) menghasilkan bayangan dramatis dan pantulan cahaya rim pada kepulan debu.

Tata suara spasial: Audio spasial binaural dengan deru angin kencang yang berubah frekuensi seiring percepatan, nafas berat pengendara di balik helm full-face, suara tapak ban bergerigi mencakar tanah berbatu, dan denting batu kerikil menghantam rangka sepeda. Kedalaman stereoskopis fotorealistis.`,
    negativePrompt: 'static camera, blurry handlebars, low framerate, flat 2d projection, cartoonish terrain, slow motion without speed sense, deformed hands, duplicate handlebars',
    technicalParameters: {
      lens: 'Dual Fisheye 180° SBS Stereoscopic, 8K 60fps ProRes RAW',
      fps: '60 fps (fluid high-speed motion without strobe artifacts)',
      fov: '180° Horizontal, 110° Vertical per eye (True VR Field-of-View)',
      lighting: 'Golden Hour Sunset (2800K), rim-lit dust particles, deep contrast valley shadows',
      motionSpeed: '75 km/h terminal downhill velocity, dynamic forward camera tilt on drops',
      audioDesign: 'Binaural 3D Spatial Audio, Brown noise wind rush, Maxxis Assegai knobby tire crunch, Chris King hub buzzing',
      topographyFeatures: 'High-density GIS digital elevation model, 45-degree slope grade, fractured shale scree, exposed cliff edges',
    },
    keyMoments: [
      { timestamp: '00:00 - 00:04', title: 'The Drop-In', visualAction: 'Rider tips over vertical ridge lip; handlebars dive 40 degrees downward, speed surges instantly from 0 to 45 km/h.', audioCue: 'Click of SPD cleats engaging, loud sharp exhale, sudden wind pitch increase.' },
      { timestamp: '00:05 - 00:11', title: 'Knife-Edge Scree Drift', visualAction: 'High-speed slide through loose shale corner with rear wheel drifting, cliff edge inches away.', audioCue: 'Violent shale grinding screech, pebbles clattering against carbon frame.' },
      { timestamp: '00:12 - 00:18', title: 'Rock Garden Gap Flight', visualAction: 'Rider bunny-hops a 12-meter boulder chasm; momentary weightless airtime revealing vast 3D valley below.', audioCue: 'Sudden silence of tire contact, wind buffeting full-face helmet vents.' },
      { timestamp: '00:19 - 00:25', title: 'Heavy Suspension Compression & Berm Whip', visualAction: 'Brutal landing, fork bottoms out with visible suspension travel, hard left high-banked berm exit at 82 km/h.', audioCue: 'Hydraulic squish of fork rebound, deep metallic tire thud, explosive dirt roost.' },
    ],
  },
  {
    id: 'ai-video-cinematic-sora-veo',
    title: 'Hyper-Cinematic AI Video Prompt (Sora / Veo 3 / Runway Gen-3)',
    titleId: 'Skrip Prompt Sinematik AI Video Generator (Sora / Veo 3 / Runway)',
    category: 'ai-video',
    targetPlatform: 'Google Veo 3 / OpenAI Sora / Runway Gen-3 Alpha / Kling AI',
    aspectRatio: '16:9 Cinema Scope 2.39:1',
    cameraPerspective: 'First-Person POV Chest Cam with GoPro Hero 13 Max Lens Mod, 155° Ultra-Wide',
    speedRating: 'Ludicrous Speed (85+ km/h)',
    topographyType: 'Eroded Canyon Topography with 3D Contour Elevation Drop-Offs',
    promptTextEn: `Cinematic ultra-realistic first-person POV shot from a downhill mountain biker's chest camera hurtling down a steep rocky alpine mountain ridge at breakneck speed of 80 km/h. In the immediate foreground, matte black carbon fiber handlebars, Shimano Saint hydraulic brake levers with visible braided steel cables, and rider's gloved hands making micro-adjustments. 

The camera plunges downwards into an extreme 3D topographic terrain: knife-edge exposed ridges, loose gravel scree switchbacks, and sheer 1,000-foot vertical cliffs on the right flank. Extreme kinetic motion blur streaks across the peripheral edges while the central trail point remains razor sharp. 

Airborne dust, spinning gravel roost, and dry pine needles spray aggressively past the camera. Golden hour backlighting creates blinding warm sunbeams bursting through mountain peaks, casting long dynamic shadows. The camera leans violently into high-banked berms with authentic gyro-stabilized physics, experiencing realistic micro-jitters as the dual-crown suspension fork compresses over jagged rock slabs. Photorealistic 35mm film grain, anamorphic lens flare, raw action sports documentary aesthetic, shot on GoPro Hero 13 HyperSmooth 6.0 in 4K 60fps.`,
    promptTextId: `Bidikan sinematik POV sudut pandang orang pertama ultra-realistis dari kamera dada pengendara sepeda downhill yang meluncur kencang menuruni punggung gunung terjal dengan kecepatan 80 km/jam. Di bagian depan tampak stang sepeda serat karbon hitam matte, tuas rem hidrolik Shimano Saint dengan kabel baja kepang, dan kedua tangan bersarung tangan pengendara melakukan koreksi kemudi mikro.

Kamera terjun ke bawah menyusuri medan topografi 3D ekstrem: punggungan sempit setajam silet, belokan tajam berkerikil lepas, dan jurang tebing vertikal 300 meter di sisi kanan. Efek motion blur kinetik membentang kuat di tepi layar sementara titik fokus jalur tetap tajam.

Butiran debu tanah, lontaran batu kerikil, dan serpihan melesat cepat melewati kamera. Cahaya matahari senja (golden hour) menembus celah puncak gunung menghasilkan flare lensa sinematik. Kamera miring dinamis saat menikung tajam di tanggul berm dengan getaran mikro realistis saat garpu suspensi sepeda menelan bebatuan terjal. Kualitas video aksi olahraga Red Bull kelas dunia, 4K 60fps.`,
    negativePrompt: 'smooth calm ride, slow movement, stationary camera, CGI plastic look, flat light, warped handlebars, third person view, artificial video game UI, overexposed white sky, morphing terrain',
    technicalParameters: {
      lens: '12mm Anamorphic Ultra-Wide Prime, GoPro Max Lens Mod 155°',
      fps: '60fps high shutter angle 180° for natural cinematic motion blur',
      fov: '120° Wide angle with subtle peripheral barrel distortion',
      lighting: 'Golden Hour Rim Lighting, high dynamic range volumetric sunbursts',
      motionSpeed: 'High downhill kinetic velocity, dynamic camera pitch and roll banking',
      audioDesign: 'Hydraulic disc brake rub, screaming high-frequency tire knob vibration',
      topographyFeatures: 'Photogrammetry 3D elevation scan, steep 50% grade incline, jagged limestone boulders',
    },
    keyMoments: [
      { timestamp: '00:00 - 00:05', title: 'Canyon Lip Crest', visualAction: 'Camera tilts forward over 50-degree vertical chute; rocks scatter downward into abyss.', audioCue: 'Rapid tire tread buzzing, rider sharp gasp.' },
      { timestamp: '00:05 - 00:10', title: 'Scree Slope Drift', visualAction: 'Bicycle slides sideways in high-speed dirt rooster-tail; handlebars counter-steer instantly.', audioCue: 'Avalanche sound of cascading scree and stones.' },
      { timestamp: '00:10 - 00:15', title: 'Forest Chute Transition', visualAction: 'Sudden high-speed plunge from bare rock into dark pine canopy with flickering god-rays.', audioCue: 'Wind tone drops to hollow roar, tire hum on packed loam.' },
    ],
  },
  {
    id: 'ue5-virtual-reality-engine',
    title: 'Unreal Engine 5 & Unity VR 3D Topography Prompt Architecture',
    titleId: 'Arsitektur Prompt Topografi 3D & Unreal Engine 5 VR Simulation',
    category: 'ue5-engine',
    targetPlatform: 'Unreal Engine 5.4 / Unity HDRP / OpenXR Spatial VR',
    aspectRatio: 'OpenXR Native Stereoscopic Display',
    cameraPerspective: 'First Person VR Pawn (Attached to virtual bike headtube with 6-DOF tracking)',
    speedRating: 'Variable Physics-Driven (40 - 95 km/h)',
    topographyType: 'Nanite Landscape DEM (Digital Elevation Model) with Heightmap Displacement',
    promptTextEn: `[UE5 VR / Spatial Prompt Blueprint]:
Create an interactive 6-DOF VR downhill mountain bike simulation in Unreal Engine 5.4 with Nanite Landscape displacement. 
- Topography: Import 1-meter resolution LiDAR heightmap of Whistler Mountain Peak-to-Creek descent. Procedural landscape material using slope-based auto-layer blending (Angle > 45°: fractured granite rock cliff; Angle 25°-45°: loose scree/gravel with physics particle collision; Angle < 25°: packed dirt singletrack with berm splines).
- Camera/VR Rig: OpenXR VR Pawn attached to bike stem with dynamic spring-arm suspension damping. Camera FOV dynamically lerps from 90° (idle) to 125° (at 80 km/h). Procedural camera shake blueprint driven by wheel surface collision telemetry.
- Post-Process Volume: Custom Niagara motion blur pass concentrating on screen edges, Lumen real-time global illumination with Sun Angle at 15° for extreme relief shadow casting across topographic ridges.
- Bike Mesh: High-fidelity Carbon DH bike rig with functional front Fox 40 / rear DHX2 coil suspension physics constraints, rotating wheels with velocity-matched spokes blur, and interactive physical handlebar controls.`,
    promptTextId: `[Blueprint Prompt Simulasi Topografi 3D Unreal Engine 5]:
Bangun simulasi VR sepeda gunung downhill 6-DOF interaktif di Unreal Engine 5.4 menggunakan teknologi Nanite Landscape.
- Topografi: Impor peta elevasi digital (LiDAR DEM) resolusi tinggi lereng gunung terjal. Material lanskap prosedural berbasis kemiringan (Kemiringan > 45°: tebing granit bergerigi; 25°-45°: kerikil lepas dengan tabrakan partikel fisik; < 25°: jalur tanah padat berbelok).
- Rig Kamera VR: VR Pawn OpenXR dipasang pada stem stang dengan suspensi peredam pegas dinamis. FOV kamera melebar dinamis dari 90° hingga 125° saat kecepatan mencapai 80 km/jam. Blueprint guncangan kamera prosedural dipicu sensor kontak roda dengan batu.
- Pencahayaan & Efek: Lumen Global Illumination real-time sudut matahari rendah (15°) memunculkan bayangan kontur topografi 3D dramatis. Partikel debu Niagara yang berhamburan ke lensa saat ban bergesekan.
- Rangka Sepeda: Model 3D sepeda downhill serat karbon dengan simulasi fisika suspensi depan-belakang yang memantul dan stang yang dapat dikendalikan langsung secara interaktif.`,
    technicalParameters: {
      lens: 'OpenXR Asymmetric Frustum Projection per Eye',
      fps: '90 - 120 fps stable minimum for zero VR motion sickness',
      fov: '110° - 130° native headset FOV with velocity-warp',
      lighting: 'Lumen Real-Time GI, Directional Sun at 15° altitude, Volumetric Fog',
      motionSpeed: 'Physics-based gravity down slope, up to 26 m/s',
      audioDesign: 'Meta XR Audio SDK / SteamAudio spatialized 3D sound cones',
      topographyFeatures: 'Nanite 4K Heightmap, Procedural foliage pine biome, spline-based banked berms',
    },
  },
  {
    id: 'director-screenplay-script',
    title: 'Cinematic Director Screenplay: Downhill POV Sequence',
    titleId: 'Naskah Skenario Sutradara & Storyboard Shot-by-Shot',
    category: 'director-script',
    targetPlatform: 'Film Production / Cinematic Video / Shot Breakdown',
    aspectRatio: '2.39:1 Anamorphic Panavision',
    cameraPerspective: 'POV Chest Gimbal + Gyro Helmet Cam with HUD Telemetry',
    speedRating: 'Progressive Escalation (30 km/h -> 88 km/h)',
    topographyType: '3D Topographic Ridge to Valley Basin Descent',
    promptTextEn: `[SCENE BREAKDOWN: THE VERTICAL DESCENT]
SCENE 1: THE RIDGE DROP-IN (ALTITUDE: 2,840M)
CAMERA: POV chest-mount looking down past the carbon handlebars into an abyss. Front tire teeters on the knife-edge cliff.
ACTION: Rider's gloved fingers squeeze the brake levers twice. A sharp breath exhales through the helmet grill. Rider drops in. The world tilts 45 degrees downward. Speedometer HUD surges from 0 to 48 km/h in 2.2 seconds.
AUDIO: Sudden wind roar drowns out silence. Knobby tires buzz violently over fractured slate.

SCENE 2: THE SCREE BLIND CORNER (ALTITUDE: 2,420M)
CAMERA: POV banks hard left at 55 degrees. Lens is inches from the jagged cliff wall on the right; the left is 500 meters of empty air.
ACTION: Rear brake locks slightly; bicycle drifts 15 degrees into a scree-roost slide. Flying shale chips spray past the camera lens. Sunlight flashes rhythmically through dust clouds.
SPEED: 68 km/h. Heart rate telemetry flashes: 174 BPM.

SCENE 3: THE GAP JUMP OVER THE CANYON CHASM (ALTITUDE: 2,150M)
CAMERA: The trail abruptly terminates at a natural rock kicker ramp.
ACTION: The bike launches. Complete weightlessness. The camera glides 15 meters over an open rocky chasm. The entire 3D topographic relief of the mountain below is laid bare in golden sunlight.
AUDIO: Instant dead silence. Only the high-pitched hiss of wind rushing through helmet vents.
LANDING: Brutal compression. Front fork dives 200mm, bottoming out. Rider absorbs with legs, immediately accelerating into the bottom forest flow. SPEED: 88 km/h.`,
    promptTextId: `[BREAKDOWN SKENARIO & ARAHAN SUTRADARA: THE VERTICAL DESCENT]
ADEGAN 1: THE RIDGE DROP-IN (KETINGGIAN: 2.840M)
KAMERA: POV kamera dada menatap ke bawah melewati stang serat karbon menuju jurang curam. Ban depan bertengger di bibir tebing sempit.
AKSI: Jari pengendara menekan tuas rem dua kali. Tarikan nafas dalam terdengar dari balik helm. Sepeda terjun. Dunia miring 45 derajat. Telemetri speedometer melonjak dari 0 ke 48 km/jam dalam 2,2 detik.
AUDIO: Deru angin kencang langsung menyapu kesunyian. Ban bergerigi berdecit keras di atas batu lempeng.

ADEGAN 2: TIKUNGAN HANYUT DI LERENG KERIKIL (KETINGGIAN: 2.420M)
KAMERA: POV miring tajam ke kiri 55 derajat. Lensa hanya berjarak beberapa inci dari dinding tebing batu.
AKSI: Rem belakang mengunci sejenak; sepeda meluncur miring (drift) dengan semburan kerikil dan debu tebal. Cahaya matahari senja berkilauan di antara kepulan debu.
KECEPATAN: 68 km/jam. Detak jantung di layar: 174 BPM.

ADEGAN 3: LOMPATAN GAP JUMP MELINTASI JURANG (KETINGGIAN: 2.150M)
KAMERA: Jalur tanah mendadak terputus di bibir ramp batu alami.
AKSI: Sepeda melayang di udara. Gravitasi seolah lenyap selama 2 detik. Kamera terbang sejauh 15 meter melintasi celah jurang curam. Seluruh kontur topografi 3D lembah terbentang megah di bawah sinar keemasan.
AUDIO: Kesunyian seketika, hanya siulan angin kencang di ventilasi helm.
PENDARATAN: Benturan keras teredam suspensi depan 200mm. Kaki pengendara menyerap gaya gravitasi, langsung melesat masuk ke rute hutan bawah. KECEPATAN: 88 km/jam.`,
    technicalParameters: {
      lens: 'Panavision C-Series 35mm Anamorphic, Flare Streak T-Stop 2.8',
      fps: '24fps with specialized 48fps high-crank on gap jump',
      fov: '115° Ultra-Cinematic perspective',
      lighting: 'Golden Hour 15° Low Sun with natural anamorphic lens flare',
      motionSpeed: 'Kinetic escalating speed ramping',
      audioDesign: 'Dolby Atmos 7.1.4 Surround Master with Subwoofer LFE rumble on landing',
      topographyFeatures: 'Complex 3D topography profile: Ridge crest -> Scree chute -> Canyon gap -> Forest berm basin',
    },
    keyMoments: [
      { timestamp: 'SCENE 01', title: 'The Vertical Drop-In', visualAction: 'Nose dives over edge; explosive gravity acceleration.', audioCue: 'Sharp breath, instant wind pitch crescendo.' },
      { timestamp: 'SCENE 02', title: 'The Scree Drift', visualAction: 'Rear wheel drifts at 68 km/h; rocks cascade over cliff.', audioCue: 'Screeching gravel friction, frame pinging.' },
      { timestamp: 'SCENE 03', title: 'The 15m Gap Jump', visualAction: 'Weightless flight through golden air over 3D canyon.', audioCue: 'Eerie wind silence followed by explosive landing thud.' },
    ],
  },
  {
    id: 'architecture-showcase-panel-prompt',
    title: 'Project Architecture & Showcase Panel Blueprint (Format GLB & Firebase)',
    titleId: 'Prompt Arsitektur Proyek, Panel Showcase, Format GLB & Firebase Aktif',
    category: 'project-showcase',
    targetPlatform: 'Web Applet / React Three.js / Firebase Cloud / AI UI Generator',
    aspectRatio: '16:9 Interactive Dashboard & Infographic Card Layout',
    cameraPerspective: 'Dashboard Overview with Live 3D Viewport & Cloud Synchronizer',
    speedRating: 'Full-Stack Realtime Sync (60 FPS Simulation + Sub-100ms Firestore Latency)',
    topographyType: 'Comprehensive Modular Architecture Blueprint',
    promptTextEn: `[PROMPT GENERATOR: DOWNHILLVR STUDIO SHOWCASE PANEL & FIREBASE ACTIVATION (FORMAT GLB)]
Create a modern, high-tech, dark-themed Project Overview & Architecture Showcase Panel for "DownhillVR Studio - VR Downhill MTB 3D Simulator" with active Firebase Firestore synchronization and 3D Asset GLB (.glb) specifications.

The panel layout must feature modular glassy cards (slate-900/90 with amber/emerald highlights):
1. HEADER & STATUS:
   - Title: "DownhillVR Studio - VR Downhill MTB 3D Simulator"
   - Active status badges: "Firebase Firestore: CONNECTED", "3D Engine: Three.js WebGL 60FPS", "Asset Standard: GLB (glTF 2.0 Binary)".
2. CARD 1 - "PROJECT GOALS":
   - Realistic high-speed downhill mountain bike simulation reaching up to 95 km/h.
   - Dual-perspective switching (First-Person Helmet POV with carbon handlebars vs Third-Person Chase Cam).
   - Dynamic 6,000m alpine-to-valley terrain with clear sunny sky, smooth berm flow trail, and zero harsh stutter.
   - Global real-time leaderboards and cloud persistence powered by Google Firebase.
3. CARD 2 - "USED TECHNOLOGIES":
   - Three.js WebGL (60 FPS render loop, procedural terrain, shadow maps, camera lerp smoothing).
   - React 19 + TypeScript (modular state, real-time telemetry).
   - Google Firebase (Firestore real-time onSnapshot sync, Google Authentication, security rules).
   - Tailwind CSS v4 (glassmorphism UI, responsive HUD).
   - GLB / glTF 2.0 3D Format (binary packed meshes, PBR metallic-roughness materials, embedded textures).
   - WebXR & SBS Stereo Engine (64mm IPD for VR headsets).
4. CARD 3 - "CARA KERJA / WORKFLOW PIPELINE":
   - Step 1: Terrain & Topography Mesh Generation (6,000m elevation drop, sunlit pine forest canopy).
   - Step 2: 3D Bike & Rider Physics (GLB hierarchy, rotating 29" knobby wheels, fork suspension, lean angle).
   - Step 3: Dual Camera System (FPS POV vs TPS Chase with velocity-based camera damping).
   - Step 4: Live Telemetry HUD (Speed km/h, Altitude, Incline %, G-Force, Braking indicator).
   - Step 5: Firebase Cloud Synchronization (Auto-record ride sessions, instant leaderboard updates).
5. CARD 4 - "3D ASSET SPECIFICATION (FORMAT GLB)":
   - Detailed specifications and AI generation prompts for MTB Bike (.glb) and Rider Character (.glb).
   - Node hierarchy: Root -> Frame -> Fork -> Handlebars -> FrontWheel -> RearWheel -> Drivetrain.
   - Materials: Carbon Matte, Fox Kashima Gold, Anodized Alloy, High-Grip Rubber, Lycra Jersey.
6. CARD 5 - "FIREBASE LIVE CONSOLE & DIAGNOSTICS":
   - Real-time connection indicator, latency tester, Google Auth status, and cloud prompt saver.`,
    promptTextId: `[PROMPT GENERATOR: MEMBUAT PANEL ARSITEKTUR PROYEK DOWNHILLVR & FIREBASE AKTIF (FORMAT GLB)]
Buat panel showcase dan arsitektur proyek modern bertema gelap futuristik untuk "DownhillVR Studio - VR Downhill MTB 3D Simulator" dengan integrasi Firebase Firestore aktif dan standar aset 3D format GLB (.glb).

Struktur Panel & Kartu Infografis:
1. HEADER & STATUS:
   - Judul: "DownhillVR Studio – Architecture & System Overview"
   - Lencana status aktif: "Firebase Cloud: TERHUBUNG", "3D WebGL: 60 FPS", "Standar Model: GLB (.glb)".
2. KARTU 1 - "PROJECT GOALS (TUJUAN PROYEK)":
   - Simulasi turunan sepeda gunung (MTB) realistis hingga 95 km/jam dengan fisika inersia dan gravitasi.
   - Pergantian kamera instan antara First-Person POV (terlihat stang & sarung tangan) dan Third-Person (tampilan penuh pengendara).
   - Lingkungan pegunungan 3D 6.000m dengan langit biru cerah alami dan jalur turunan mulus tanpa guncangan kasar.
   - Papan rekor global dan penyimpanan skrip berbasis cloud menggunakan Google Firebase Firestore.
3. KARTU 2 - "USED TECHNOLOGIES (TEKNOLOGI YANG DIGUNAKAN)":
   - Three.js & WebGL: Render loop requestAnimationFrame 60 FPS, mesh tanah prosedural, bayangan dinamis.
   - React 19 + TypeScript: Arsitektur modular, manajemen status telemetri berkecepatan tinggi.
   - Google Firebase: Database real-time Firestore, autentikasi Google, keamanan firestore.rules.
   - Tailwind CSS: Desain dashboard glassmorphism, HUD kecepatan dan elevasi responsif.
   - Format GLB (.glb): Format 3D biner efisien standar glTF 2.0 untuk model sepeda dan karakter rider.
   - WebXR & VR Stereo: Mode pandangan Side-by-Side (SBS) dengan IPD 64mm untuk headset VR.
4. KARTU 3 - "CARA KERJA / WORKFLOW SIMULASI":
   - Langkah 1: Inisialisasi Topografi & Terrain (ketinggian 6.000 mdpl, langit cerah, vegetasi pinus instanced).
   - Langkah 2: Model & Fisika Sepeda GLB (poros roda Torus berputar, suspensi memantul, kemiringan stang).
   - Langkah 3: Interpolasi Kamera Damping (gerakan halus tanpa patah-patah).
   - Langkah 4: Kalkulasi Telemetri HUD (kecepatan km/jam, elevasi, G-Force, jarak tempuh).
   - Langkah 5: Sinkronisasi Cloud Firebase (simpan otomatis ke koleksi 'rides' dan 'prompts').
5. KARTU 4 - "SPESIFIKASI MODEL 3D FORMAT GLB (.GLB)":
   - Hirarki node GLB untuk rangka sepeda, garpu fork suspensi depan, setang, roda depan & belakang berputar bebas.
   - Model karakter manusia pengendara MTB berhelm full-face, jersey, sarung tangan, dan sepatu olahraga.
6. KARTU 5 - "KONSOL & DIAGNOSTIK FIREBASE AKTIF":
   - Status login akun Google, tombol uji tulis/baca Firestore, dan latency real-time.`,
    negativePrompt: 'cluttered layout, low contrast text, broken wireframe, missing icons, slow response, mock data',
    technicalParameters: {
      lens: 'Responsive Glassmorphic UI Dashboard Layout',
      fps: '60 FPS synchronized interface',
      fov: '100% responsive fluid grid system',
      lighting: 'Neon Amber (#f59e0b) and Emerald (#10b981) accent glows on Slate-950 dark background',
      motionSpeed: 'Interactive tab switching with instant clipboard copying and Firebase sync',
      audioDesign: 'Tactile UI feedback sounds',
      topographyFeatures: 'Interactive Card System: Goals -> Tech Stack -> Workflow -> GLB Specs -> Firebase Status',
    },
    keyMoments: [
      { timestamp: 'PANEL 01', title: 'Project Goals Card', visualAction: 'Menampilkan 5 pilar utama simulator Downhill MTB 3D.', audioCue: 'Subtle UI hover tick.' },
      { timestamp: 'PANEL 02', title: 'Used Technologies Card', visualAction: 'Grid 6 teknologi inti: Three.js, React, Firebase, Tailwind, GLB, WebXR.', audioCue: 'Click acknowledgement.' },
      { timestamp: 'PANEL 03', title: 'Workflow Pipeline Card', visualAction: 'Diagram 5 langkah alur simulasi dari terrain hingga sinkronisasi cloud.', audioCue: 'Step progress beep.' },
      { timestamp: 'PANEL 04', title: '3D Asset GLB Specs', visualAction: 'Spesifikasi node tree dan prompt pembuatan model 3D sepeda & rider format GLB.', audioCue: 'Copy prompt chime.' },
    ],
  },
  {
    id: 'glb-mtb-bike-asset-generator',
    title: 'Downhill MTB Bike 3D Model Asset (Format GLB / glTF 2.0 Binary)',
    titleId: 'Spesifikasi & Prompt Model 3D Sepeda MTB Downhill Format GLB (.glb)',
    category: 'glb-asset',
    targetPlatform: 'Blender 4.2 / Tripo3D / Meshy AI / Three.js GLTFLoader',
    aspectRatio: '1:1 3D Object Centered Pivot',
    cameraPerspective: '360 Turntable Orbit View around 3D Bike Model',
    speedRating: 'PBR Realtime Low-Poly Optimized (< 45,000 Triangles)',
    topographyType: 'Standalone Rigid 3D Asset with Separated Articulated Joints',
    promptTextEn: `[3D ASSET GENERATOR PROMPT - FORMAT GLB / GLTF 2.0 BINARY]
Create a production-ready, highly detailed 3D model of a Professional Downhill Mountain Bike (MTB) exported in GLB (.glb) format with physically based rendering (PBR) metallic-roughness textures.

TECHNICAL HIERARCHY FOR GLB EXPORT:
- Root Node: "MTB_Bike_Root"
  ├── Node: "Frame_Main_Triangle" (Matte black unidirectional carbon fiber with subtle glossy brand decals)
  ├── Node: "Rear_Swingarm" (Pivot-constrained suspension link with Fox DHX2 coil rear shock and orange spring)
  ├── Node: "Front_Fork_Crown" (Fox 40 Kashima Gold stanchions with black magnesium lower legs)
  │    ├── Node: "Handlebars_Stem" (800mm wide carbon riser bar, textured rubber grips, Shimano Saint hydraulic brake levers)
  │    └── Node: "Front_Wheel_Assembly" (Rotatable on X-axis: 29-inch DT Swiss aluminum rim, 32 black spokes, Maxxis Assegai 2.5" knobby tire with realistic tread blocks, 203mm ventilated steel disc rotor)
  ├── Node: "Rear_Wheel_Assembly" (Rotatable on X-axis: 27.5-inch rim, 12-speed cassette cogset, 203mm disc rotor, Maxxis Minion DHR II tire)
  ├── Node: "Drivetrain" (Hollowtech crankset, flat pedals with traction pins, chain routed through rear derailleur cage)
  └── Node: "Saddle_Seatpost" (Ergonomic slim downhill saddle with titanium rails, dropper seatpost)

MATERIAL SPECIFICATIONS:
- Textures: Embedded 2K PNG in GLB (BaseColor, MetallicRoughness, Normal map DirectX/OpenGL format, Ambient Occlusion).
- Polycount: Optimized for 60 FPS WebGL rendering (between 25,000 and 42,000 polygons, all quads/triangles).
- Scale: 1 unit = 1 meter in real world (Wheelbase: 1.28m, Handlebar width: 0.80m, Standover height: 0.72m).`,
    promptTextId: `[PROMPT GENERATOR MODEL 3D SEPEDA MTB DOWNHILL - FORMAT GLB / GLTF 2.0]
Buat model 3D sepeda gunung downhill profesional siap pakai (production-ready) dengan ekspor berformat GLB (.glb) menggunakan material PBR metallic-roughness fotorealistis.

STRUKTUR NODE HIERARKI FORMAT GLB:
- Root Node: "MTB_Bike_Root"
  ├── Node: "Frame_Main" (Rangka serat karbon hitam matte dengan aksen decals oranye-kuning cerah)
  ├── Node: "Rear_Suspension" (Lengan ayun belakang dengan peredam kejut pegas coil Fox DHX2)
  ├── Node: "Fork_Depan" (Garpu suspensi ganda Fox 40 stanchion emas Kashima Coat)
  │    ├── Node: "Setang_Handlebar" (Stang karbon lebar 800mm, grip karet berpola, tuas rem hidrolik aluminium)
  │    └── Node: "Roda_Depan" (Dapat berputar bebas pada sumbu poros roda: pelek 29 inci, 32 jari-jari hitam, ban karet bertapak kasar, piringan cakram rem 203mm)
  ├── Node: "Roda_Belakang" (Dapat berputar bebas: pelek 27.5 inci, sproket 12-speed, piringan cakram rem belakang)
  ├── Node: "Drivetrain_Pedal" (Crankset aluminium kokoh, pedal flat bertapak pin logam, rantai baja)
  └── Node: "Sadel" (Sadel ramping ergonomis downhill dengan rel titanium)

SPESIFIKASI TEKNIS GLB:
- Format File: GLB (.glb biner glTF 2.0) dengan tekstur embedded.
- PBR Material: BaseColor (Albedo), Metallic, Roughness, Normal Map, dan AO.
- Jumlah Poligon: Optimal untuk web Three.js 60 FPS (25.000 - 40.000 triangles).
- Skala: 1 unit = 1 meter (Panjang sepeda: 1,8m, Lebar stang: 0,8m, Tinggi sadel: 0,9m).`,
    negativePrompt: 'distorted wheels, bent rims, missing spokes, low poly artifacts, missing textures, unrigged components',
    technicalParameters: {
      lens: 'GLB Binary Mesh Container (glTF 2.0)',
      fps: 'Real-time 60 FPS WebGL performance target',
      fov: 'Full 360 degree turntable articulation',
      lighting: 'PBR Studio HDRI Environment with neutral 5500K key light',
      motionSpeed: 'Independent wheel spin and fork compression transforms',
      audioDesign: 'N/A (3D Static / Articulated Asset)',
      topographyFeatures: 'Articulated pivot points for fork steering and wheel rotation',
    },
  },
  {
    id: 'glb-rider-character-rigged',
    title: 'MTB Pro Downhill Rider Character Rigged (Format GLB / glTF 2.0 Binary)',
    titleId: 'Spesifikasi & Prompt Model Karakter Rider MTB Berhelm Rigged Format GLB (.glb)',
    category: 'glb-asset',
    targetPlatform: 'Mixamo / Blender Rigify / Three.js SkinnedMesh GLB',
    aspectRatio: '1:1 Character T-Pose / Downhill Riding Pose',
    cameraPerspective: '3D Character Showcase View',
    speedRating: 'Skeletal Mesh Rigged (Bone Skinning, 4 weights per vertex)',
    topographyType: 'Humanoid Biped Skeleton for Downhill Attack Position',
    promptTextEn: `[3D CHARACTER GENERATOR PROMPT - FORMAT GLB WITH SKELETON RIG]
Create a realistic 3D model of a male/female professional downhill MTB rider in athletic riding attack stance, exported in GLB (.glb) format with a standard humanoid skeletal rig.

ANATOMY & GEAR SPECIFICATIONS:
- Head: Full-face carbon downhill helmet (Troy Lee Designs / Fox Rampage Pro Carbon) with tinted goggles resting on the face mask. Detailed mouth grill and aerodynamic chin guard.
- Torso: Long-sleeve breathable downhill racing jersey with sponsor patterns, protective spine guard, and elbow pads worn under jersey. Athletic muscular posture bent forward in active downhill attack position.
- Hands: Pre-posed gripping hands wearing textured reinforced downhill gloves (silicone palm grip, knuckle protection) connected to the bike handlebar grips.
- Legs: Durable Kevlar-reinforced downhill riding trousers with articulated knee pads underneath.
- Feet: Stiff-soled flat downhill mountain bike shoes (Five Ten Impact Pro style) planted firmly on the pedals.

GLB RIGGING & EXPORT REQUIREMENTS:
- Skeletal Hierarchy: Root -> Hips -> Spine -> Spine1 -> Neck -> Head; Clavicle -> Shoulder -> Arm -> Forearm -> Hand -> Fingers; Thigh -> Calf -> Foot -> ToeBase.
- Pre-baked Animation Clips in GLB: "Idle_Pedal_Stance", "Hard_Turn_Left", "Hard_Turn_Right", "Braking_Tuck", "Jump_Extension".
- File format: Single self-contained .glb binary file with embedded PBR textures.`,
    promptTextId: `[PROMPT GENERATOR MODEL 3D KARAKTER PENGENDARA MTB RIGGED - FORMAT GLB (.GLB)]
Buat model 3D karakter atlet balap downhill mountain bike (MTB) profesional dengan postur tubuh membungkuk alami (downhill attack position), diekspor dalam format GLB (.glb) lengkap dengan tulang rig humanoid dan animasi siap pakai.

DETAIL PERLENGKAPAN & ANATOMI:
- Kepala: Helm full-face downhill serat karbon aerodinamis dengan kacamata goggle lensa pelangi/cermin.
- Tubuh: Jersey balap lengan panjang bersirkulasi udara dengan bantalan pelindung dada dan punggung.
- Lengan & Tangan: Lengan ditekuk alami menahan stang, kedua tangan memakai sarung tangan balap tebal bertapak silikon mencengkeram handgrip setang.
- Kaki: Celana panjang olahraga downhill dengan pelindung lutut (knee guard), posisi kaki ditekuk fleksibel berdiri di atas pedal.
- Sepatu: Sepatu flat pedal berdaya cengkeram tinggi bertengger kokoh di pin pedal.

SPESIFIKASI RIGGING & FORMAT GLB:
- Format: GLB (.glb biner glTF 2.0) dengan tulang humanoid (SkinnedMesh) kompatibel Three.js.
- Rig Tulang: Pinggul, tulang belakang, leher, kepala, bahu, siku, pergelangan tangan, paha, lutut, tumit.
- Klip Animasi bawaan GLB: Pose membungkuk turunan, miring ke kiri saat berbelok, miring ke kanan, dan menyerap benturan pendaratan lompatan.`,
    negativePrompt: 'detached limbs, black sphere head, untextured mannequin, stiff upright pose, disconnected hands',
    technicalParameters: {
      lens: 'Rigged SkinnedMesh in GLB Binary Format',
      fps: '60 FPS Skeletal Animation deformation',
      fov: '3D Full Body Humanoid Proportions',
      lighting: 'PBR Textures with fabric sheen, metallic helmet, and rubber soles',
      motionSpeed: 'Dynamic reactive body lean driven by bike velocity & steering',
      audioDesign: 'N/A (3D Character Mesh)',
      topographyFeatures: 'Pre-rigged bone attachments for bike handlebars and pedals',
    },
  },
  {
    id: 'branding-animated-logo',
    title: 'DownhillVR Studio Animated Logo & 3D Title Card Reveal',
    titleId: 'Animasi Pembuka Logo Studio 3D Sinematik & Kartu Judul VR',
    category: 'branding-intro',
    targetPlatform: 'AI Video (Sora / Veo / Runway Gen-3) & Unreal Engine 5 Intro',
    aspectRatio: '16:9 Cinematic Widescreen & 9:16 Social Teaser',
    cameraPerspective: 'Dynamic Macro Orbit & Fast Push-in to Logo Mark',
    speedRating: 'High-Impact Logo Reveal (0:00 to 0:05)',
    topographyType: 'Dark Slate Topographic Relief Background with Neon Grid',
    promptTextEn: `[CINEMATIC OPENING TITLE CARD & STUDIO LOGO ANIMATION]
A high-budget cinematic video opening sequence revealing the official "DOWNHILL VR: METROPOLIS DOMINATION" studio logo.

VISUAL SEQUENCE:
- 0:00 - Pitch black darkness suddenly illuminated by a glowing cyan laser beam tracing the angular silhouette of an alpine mountain crest across dark carbon-textured slate.
- 0:02 - The camera sweeps into an aggressive low-angle macro view as a heavy downhill bike tire with aggressive knobby tread shreds through holographic contour lines, kicking up burning golden sparks.
- 0:03 - The camera zooms back rapidly into a centered composition: the geometric mountain emblem snaps into place, glowing with an energetic cyan (#06b6d4) and amber (#f59e0b) neon rim light.
- 0:04 - Bold industrial metallic typography "DOWNHILL VR" slams down with subtle optical camera shake, followed by the subtitle "METROPOLIS DOMINATION 3D" in crisp monospace lettering with lens flare.
- Atmosphere: Volumetric fog, floating dust motes, anamorphic horizontal streak flare, 8K ultra-sharp studio render.

AUDIO DESIGN:
Deep cinematic sub-bass whoosh boom, followed by the crisp mechanical click of a bicycle freehub ratchet, electric spark zap, and a heavy metallic impact thud.`,
    promptTextId: `[PROMPT ANIMASI PEMBUKA LOGO STUDIO 3D & KARTU JUDUL SINEMATIK]
Rangkaian animasi pembuka (intro sequence) sinematik berstandar studio game AAA untuk memunculkan logo resmi "DOWNHILL VR: METROPOLIS DOMINATION".

URUTAN VISUAL:
- Detik 0:00 - Kegelapan total mendadak diterangi sinar laser sian yang menggambar kontur punggung gunung alpen tajam di atas lempengan batu slate hitam.
- Detik 0:02 - Kamera bergerak cepat dari sudut rendah (macro shot) saat roda sepeda downhill bertapak kasar mencakar garis kontur hologram, melontarkan percikan api keemasan.
- Detik 0:03 - Kamera bergerak mundur secara dinamis ke tengah layar: lambang perisai gunung geometris terkunci dengan pendaran neon biru sian (#06b6d4) dan oranye keemasan (#f59e0b).
- Detik 0:04 - Tipografi logam industrial kokoh "DOWNHILL VR" terpasang tegas dengan guncangan halus kamera sinematik, diiringi sub-judul "METROPOLIS DOMINATION 3D" beraksen flare lensa anamorfik.
- Atmosfer: Kabut volumetrik tipis, partikel debu melayang dalam sinar cahaya, render ultra-detail 8K.

DESAIN AUDIO:
Suara dengung sub-bass mendalam, diikuti bunyi khas gemerincing ratchet hub sepeda freewheel berputar kencang, letupan statis listrik, dan dentuman logam penutup yang megah.`,
    negativePrompt: 'blurry text, misspelled logo, cheap clip art, 2D flat drawing, pixelated edges, low framerate',
    technicalParameters: {
      lens: 'Anamorphic 35mm T1.8 Lens with horizontal blue flare',
      fps: '60 FPS Ultra-fluid Motion',
      fov: '70° Dynamic Camera Orbit',
      lighting: 'Dark Studio Rim Lighting with Cyan & Amber Neon Fill',
      motionSpeed: 'Snap-zoom & decelerating inertia stop',
      audioDesign: 'Binaural sub-bass drop, bicycle ratchet whine, metallic impact',
      topographyFeatures: 'Laser-etched 3D contour lines on dark obsidian bedrock',
    },
  },
  {
    id: 'loading-screen-vr-hud',
    title: 'Sci-Fi VR Loading Screen & Mission Briefing Holographic HUD',
    titleId: 'Layar Pemuatan (Loading Screen) Holografik VR & Pengarahan Rute 6.000m',
    category: 'ui-loading-legal',
    targetPlatform: 'Unity / Unreal Engine 5 VR UI & AI Video UI Mockup',
    aspectRatio: '16:9 Widescreen & VR Stereoscopic Display',
    cameraPerspective: 'Floating Diegetic 3D Holographic HUD in VR Cockpit',
    speedRating: 'Interactive Boot Sequence (Pulsing 0% to 100% Progress)',
    topographyType: '3D Wireframe LiDAR DEM of 6,000m Descent Path',
    promptTextEn: `[VR LOADING SCREEN & MISSION BRIEFING HUD PROMPT]
A high-tech diegetic virtual reality loading screen and mission briefing interface floating in stereoscopic 3D space.

INTERFACE ELEMENTS:
- Center Stage: A rotating neon 3D holographic wireframe mesh of the 6,000-meter mountain-to-metropolis descent course, showing glowing checkpoint nodes (Start, Viaduct Kicker, Nitro Zone, Midtown, Finish Arena).
- Loading Progress Bar: A curved circular progress ring ticking up from 0% to 100% with luminous amber numerals and status text: "CALIBRATING WEBGL SHADERS", "PRELOADING RIVALS ROSTER", "CONNECTING CLOUD LEADERBOARD".
- Pro Tip Ticker: Sleek glassmorphism ticker bar cycling through arcade tips: "[SHIFT] NITRO ROCKET SURGE", "[Q/E] COMBAT STRIKES", "[1-5] FREESTYLE STUNT COMBOS".
- Player Ready Badge: Pulsing button stating "PRESS [SPACE] OR TRIGGER TO DROP IN".
- Branding & Rating: Distinctive DownhillVR vector emblem top-left, with official ESRB TEEN 13+ rating block top-right.

AESTHETICS:
Dark slate carbon textures, cyan (#38bdf8) telemetry vectors, golden yellow (#f59e0b) indicators, subtle scanlines, high-end sci-fi sports HUD design.`,
    promptTextId: `[PROMPT LAYAR PEMUATAN (LOADING SCREEN) & HUD PENGARAHAN RUTE VR]
Tampilan antarmuka pemuatan (loading screen) holografik futuristik melayang dalam ruang 3D Virtual Reality stereoskopis.

ELEMEN ANTARMUKA:
- Bagian Tengah: Model jaring 3D wireframe berputar yang menampilkan topografi lintasan 6.000m dari puncak alpen hingga pusat kota metropolis, dengan pin titik checkpoint bercahaya.
- Indikator Progres: Bar melengkung neon dengan angka persentase 0% hingga 100% dan status teks: "MEMUAT SHADER WEBGL", "MENYIAPKAN RIVAL AI", "SINKRONISASI CLUSTER FIRESTORE".
- Banner Tips Balap: Ticker tips berganti dinamis: "[SHIFT] UNTUK NITRO SURGE 120 KM/JAM", "[Q/E] PUKULAN COMBAT", "[1-5] TRIK FREESTYLE".
- Tombol Siap Meluncur: Tombol emas berkedip "TEKAN [SPASI] ATAU KLIK UNTUK MASUK LINTASAN".
- Logo & Rating: Logo resmi DownhillVR di sudut kiri atas dan badge klasifikasi usia ESRB TEEN 13+ di sudut kanan atas.

ESTETIKA:
Latar belakang gelap bertekstur serat karbon, aksen garis neon biru sian (#38bdf8), angka emas (#f59e0b), efek glassmorphism transparan.`,
    negativePrompt: 'cluttered UI, unreadable text, low resolution icons, static 2D screen, clipping elements',
    technicalParameters: {
      lens: 'Diegetic Spatial VR UI Camera',
      fps: '60 FPS Smooth HUD Animation',
      fov: '90° Wide Angle VR Cockpit',
      lighting: 'Self-illuminating neon emissive shaders',
      motionSpeed: 'Rotating 3D wireframe contour model',
      audioDesign: 'Soft digital sci-fi blips, frequency sweep, confirmation chime',
      topographyFeatures: 'Color-coded elevation gradient from alpine summit to city basin',
    },
  },
  {
    id: 'age-rating-content-advisory',
    title: 'Official Age Rating Card & Content Advisory Screen (ESRB 13+ / PEGI 12)',
    titleId: 'Kartu Klasifikasi Usia Resmi & Peringatan Konten (ESRB TEEN 13+)',
    category: 'ui-loading-legal',
    targetPlatform: 'Video Game Intro Splash Screen & Cinematic Title Sequence',
    aspectRatio: '16:9 Broadcast Quality',
    cameraPerspective: 'Static Frontal Title Card with Ambient Motion Particles',
    speedRating: 'Title Card Display (4 to 6 seconds duration)',
    topographyType: 'Minimalist Matte Obsidian Background with Subtle Grid',
    promptTextEn: `[OFFICIAL VIDEO GAME AGE RATING & CONTENT ADVISORY CARD]
A broadcast-standard video game age rating splash card adhering strictly to international ESRB and PEGI presentation guidelines.

LAYOUT & GRAPHICS:
- Left Column: Bold black-and-white ESRB "T for TEEN" emblem framed in a thick solid white border. Text beneath states: "CONTENT RATED BY ESRB".
- Right Column: High-contrast white sans-serif content descriptor bullet points:
  * MILD CARTOON COMBAT & ARCADE KNOCKOUTS
  * HIGH-SPEED VIRTUAL REALITY SPATIAL MOTION
  * ONLINE USER INTERACTION & CLOUD LEADERBOARDS
- Bottom Disclaimer: "Rated Teen 13+ for mild physical arcade action and high-velocity descent dynamics. Discretion advised for sensitive riders prone to motion sickness."
- Color Palette: Deep charcoal black (#020617) background, crisp white typography (#ffffff), subtle amber warning badge (#f59e0b).
- Background Detail: Faint holographic contour wireframe lines slowly undulating in the dark background with floating micro-dust particles.`,
    promptTextId: `[KARTU RESMI KLASIFIKASI USIA & PERINGATAN KONTEN GAME (ESRB TEEN 13+)]
Kartu pengumuman klasifikasi usia standar industri game resmi untuk pembukaan game atau video sinematik.

TATA LETAK & GRAFIS:
- Kolom Kiri: Lambang resmi ESRB huruf "T (TEEN)" berbingkai tebal hitam-putih solid dengan teks keterangan resmi di bawahnya.
- Kolom Kanan: Poin-poin deskripsi konten berhuruf tebal kontras:
  * AKSI COMBAT ARCADE RINGAN & KNOCKOUT RIVAL
  * GERAKAN KECEPATAN TINGGI VIRTUAL REALITY (POV)
  * INTERAKSI PENGGUNA ONLINE & LEADERBOARD CLOUD
- Teks Penjelasan Bawah: "Klasifikasi usia Remaja 13+ tahun. Pengendara yang sensitif terhadap motion sickness disarankan beristirahat sejenak."
- Palet Warna: Latar belakang abu-abu arang gelap (#020617), teks putih tajam (#ffffff), aksen kuning peringatan (#f59e0b).`,
    negativePrompt: 'colorful cartoon font, blurry text, crooked logo, joke rating, watermark',
    technicalParameters: {
      lens: '50mm Prime Flat Macro Lens',
      fps: '24/60 FPS Broadcast Standard',
      fov: '50° Orthographic / Flat Perspective',
      lighting: 'Neutral clean studio illumination',
      motionSpeed: 'Subtle slow fade-in and hold',
      audioDesign: 'Low ambient room tone with gentle digital confirmation chime',
      topographyFeatures: 'Barely visible laser contour lines in deep shadow',
    },
  },
  {
    id: 'legal-privacy-disclaimer',
    title: 'Legal Copyright & Privacy Policy Notice Cinematic Card',
    titleId: 'Kartu Pemberitahuan Hukum, Hak Cipta & Kebijakan Privasi Cloud',
    category: 'ui-loading-legal',
    targetPlatform: 'Commercial Game Splash Screen & AI Video Credit Sequence',
    aspectRatio: '16:9 Widescreen Cinema',
    cameraPerspective: 'Centric Flat Screen with Slow Camera Creep',
    speedRating: 'Legal Card (4 seconds display)',
    topographyType: 'Sleek Dark Slate Grid with Security Shield Iconography',
    promptTextEn: `[LEGAL NOTICE & PRIVACY POLICY CINEMATIC CARD]
A sophisticated legal disclaimer and privacy transparency screen shown at the launch of the DownhillVR interactive application.

VISUAL ELEMENTS:
- Top: An illuminated green and white security shield icon with the text: "DATA TRANSPARENCY & PRIVACY NOTICE".
- Center Paragraphs:
  "DownhillVR Studio utilizes Google Firebase Authentication and Cloud Firestore strictly for leaderboard recordkeeping and telemetry visualization. No personal identifiable information is sold or shared with third-party tracking networks. All telemetry physics (speed, G-force, altitude) are computed locally on client hardware."
- Children's Privacy Notice: "COPPA & GDPR Compliant: User accounts for riders under 13 utilize strict anonymization protocols."
- Copyright Footer: "© 2026 DownhillVR Studio. All 3D physics models, Catmull-Rom roadbed geometry, and spatial audio synthesis engines are protected. Project ID: 781b5154-f49e-456e-9281-dfafa8c1de26."
- Visual Style: Monospace and clean sans-serif typography on matte deep navy slate, with subtle green security checkmarks.`,
    promptTextId: `[KARTU PEMBERITAHUAN HUKUM, HAK CIPTA & TRANSPARANSI KEBIJAKAN PRIVASI]
Tampilan kartu transparansi privasi dan perlindungan data hukum resmi pada peluncuran simulator DownhillVR.

ELEMEN VISUAL:
- Bagian Atas: Ikon perisai keamanan hijau bercahaya dengan teks: "PEMBERITAHUAN TRANSPARANSI PRIVASI & PERLINDUNGAN DATA".
- Teks Tengah:
  "DownhillVR Studio menggunakan Google Firebase Authentication dan Cloud Firestore semata-mata untuk pencatatan skor papan peringkat dan visualisasi telemetri. Tidak ada data pribadi yang dijual atau dibagikan ke jaringan pelacak pihak ketiga. Seluruh kalkulasi fisika (kecepatan, G-force, ketinggian) diproses secara lokal di perangkat Anda."
- Kebijakan Usia Anak: "Kepatuhan COPPA & GDPR: Pengendara di bawah usia 13 tahun dilindungi dengan protokol anonimitas otomatis."
- Catatan Hak Cipta Bawah: "© 2026 DownhillVR Studio. Seluruh model 3D, geometri jalanan Catmull-Rom, dan sintesis audio spasial dilindungi hak cipta."
- Gaya Visual: Tipografi monospace rapi di atas latar slate gelap elegan dengan aksen pendar hijau keamanan.`,
    negativePrompt: 'handwritten text, illegible fine print, distracting animations, informal slang',
    technicalParameters: {
      lens: 'Clean Flat Graphic Layout',
      fps: '60 FPS Solid Framerate',
      fov: 'Centered Document View',
      lighting: 'Subtle slate rim glow',
      motionSpeed: 'Static with subtle particle shimmer',
      audioDesign: 'Soft electronic hum with clean high-frequency pad',
      topographyFeatures: 'Underlying blueprint coordinate grid',
    },
  },
];

