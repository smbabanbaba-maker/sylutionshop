"use client";
import {useEffect,useMemo,useState} from "react";
import {ExternalLink,ImageOff,Search,ShieldAlert,SlidersHorizontal} from "lucide-react";
import {getSupabaseBrowserClient} from "@/lib/supabase/browser";

type ResearchItem={
 id:string;title:string;category:string;source_url:string|null;
 origin_label:string;created_at:string;reference_market_price:string|null;
 reference_market_vendor:string|null;reference_price_checked_at:string|null;
};
/**
 * Photographs from openly licensed Wikimedia Commons files, not seller product
 * images. All are linked to the original file page for author/license/credit.
 * "example" images are of a related product family, never an exact model claim.
 */
type Photo=[file:string,hash:string,author:string,model:"type"|"example"];
const photos:Record<string,Photo>={
 "100W 12V Monocrystalline Solar Panel":["Monocrystalline_solar_panel.png","5/59","Lamiot","example"],
 "100W Bifacial Monocrystalline Solar Panel":["Monocrystalline_polycrystalline_silicon_solarcell.jpg","9/9d","Wikimedia Commons","example"],
 "100W Flexible Monocrystalline Solar Panel":["Dornbirn-Fexible_solar_panel_18Wp-02ASD.jpg","e/e5","Asurnipal","example"],
 "200W Monocrystalline Solar Panel":["Monocrystalline_silicon_solar_panel.jpg","d/d6","Wikimedia Commons","example"],
 "2020 V-Slot Aluminium Extrusion Profile":["FarmBot_Genesis_OpenBuilds_v_slot_extrusions_and_wheels_attached_to_connecting_plates.jpg","b/b6","FarmBot / Wikimedia Commons","example"],
 "2040 V-Slot Aluminium Extrusion Profile":["Eloksirani_alu-profil.JPG","7/7d","Dancili Fresl","example"],
 "A4988 Stepper Motor Driver Module":["A4988_stepper_motor_driver.jpg","9/9a","Kushagra Keshari","type"],
 "DRV8825 Stepper Motor Driver Module":["DRV8825_stepper_motor_controller_carrier.jpg","5/5e","Ogoorcs","type"],
 "ESP32-C3 Mini Board with 0.42 Inch OLED":["ESP32_SH1106_Power-Meter_01.jpg","7/74","King of Pwnt","example"],
 "ESP32-C3 SuperMini Wi-Fi BLE Development Board":["ESP32-C3_RISC-V_NodeMCU_board.jpg","9/9c","Popolon","example"],
 "ESP32-C3-MINI-1 Development Module":["ESP32-C3_RISC-V_NodeMCU_board.jpg","9/9c","Popolon","example"],
 "ESP32-S3 DevKitC N16R8 Development Board":["ESP32-S3_on_paper.jpg","3/36","VectorVoyager","example"],
 "ESP32-WROOM-32 NodeMCU Development Board":["ESP32_Espressif_ESP-WROOM-32_Dev_Board.jpg","2/20","Ubahnverleih","type"],
 "GY-521 MPU6050 Accelerometer Gyroscope Sensor":["Mpu6050-small-top-HD.jpg","2/2e","Wikimedia Commons","example"],
 "GY-NEO-6M GPS Receiver Module":["GPS_ublox_NEO-M6_Antenne.jpg","c/c4","Markus Bärlocher","example"],
 "GY-NEO-8M GPS Receiver Module":["GPS_ublox_NEO-M6_Chip.jpg","5/5b","Markus Bärlocher","example"],
 "HC-SR04 Ultrasonic Distance Sensor Module":["HC-SR04_ultrasonic_distance_sensor_module_pcb.jpg","c/c5","Suyash Dwivedi","type"],
 "HC-SR04P Ultrasonic Sensor Module":["HC_SR04_Ultrasonic_Module.jpg","d/dd","Wikimedia Commons","example"],
 "HY-SRF05 Ultrasonic Ranging Sensor":["HC_SR04_Ultrasonic_sensor_1480319_20_21_HDR_Enhancer.jpg","1/17","Nevit","example"],
 "NEMA 17 17HS4401 Stepper Motor":["Nema_17_Stepper_Motor.jpg","8/83","oomlout","example"],
 "SIM7070G LTE Cat-M / NB-IoT Module":["SimCom_SIM900_GSM-GPRS.jpg","7/7d","Aseel zm","example"],
 "SIM7600G-H 4G LTE CAT4 Module":["SimCom_SIM900_GSM-GPRS.jpg","7/7d","Aseel zm","example"],
 "SIM7670G 4G LTE Cat-1 Module":["SimCom_SIM900_GSM-GPRS.jpg","7/7d","Aseel zm","example"],
 "SIM800C Quad Band GSM GPRS Module":["SimCom_SIM900_GSM-GPRS.jpg","7/7d","Aseel zm","example"],
 "SIM800L GSM GPRS MicroSIM Module":["SimCom_SIM900_GSM-GPRS.jpg","7/7d","Aseel zm","example"],
 "SSD1306 0.91 Inch OLED 128x32 I2C Display":["MicroSD_card_connected_to_Arduino_nano_with_OLED_display.jpg","5/50","Turbospok","example"],
 "SSD1306 0.96 Inch Dual Color OLED Display":["ESP32_SH1106_Power-Meter_01.jpg","7/74","King of Pwnt","example"],
 "SSD1306 0.96 Inch OLED 128x64 I2C Display":["MicroSD_card_connected_to_Arduino_nano_with_OLED_display.jpg","5/50","Turbospok","example"],
 "TMC2208 Silent Stepper Motor Driver":["Trinamic_TMC2209_stepper_motor_controller_board.jpg","b/bb","Phiarc","example"],
 "TMC2209 V3.0 Silent Stepper Motor Driver":["Trinamic_TMC2209_stepper_motor_controller_board.jpg","b/bb","Phiarc","type"]
};
function wikiFileLink(file:string){return "https://commons.wikimedia.org/wiki/File:"+encodeURIComponent(file);}
function photoSrc([file,hash]:Photo){return "https://upload.wikimedia.org/wikipedia/commons/thumb/"+hash+"/"+encodeURIComponent(file)+"/420px-"+encodeURIComponent(file);}
function publisher(item:ResearchItem){
 if(item.reference_market_vendor)return item.reference_market_vendor;
 const link=item.source_url||"";
 if(link.includes("made-in-china.com"))return "Made-in-China";
 if(link.includes("alibaba.com"))return "Alibaba";
 return "Third-party supplier";
}
function ResearchPhoto({item}:{item:ResearchItem}){
 const p=photos[item.title];
 const [broken,setBroken]=useState(false);
 return <div className="syb-research-photo">
   {p&&!broken?<img src={photoSrc(p)} loading="lazy" decoding="async" alt={(p[3]==="type"?"Reference photograph of this product type: ":"Illustrative photo of a related product, NOT the exact model: ")+item.title} onError={()=>setBroken(true)}/>:<span className="syb-research-photo-missing"><ImageOff size={23}/> Photo unavailable</span>}
   <span className="syb-research-photo-tag">{p?.[3]==="type"?"Product-type photo":"Example photo"}</span>
   {p&&<a className="syb-research-photo-credit" href={wikiFileLink(p[0])} target="_blank" rel="noopener noreferrer" title={"Photo: "+p[2]+" via Wikimedia Commons. See original for license."}>Photo: {p[2]} · licence</a>}
 </div>;
}
export function SybanoSourcingResearch({externalSearch=""}:{externalSearch?:string}){
 const [items,setItems]=useState<ResearchItem[]>([]);
 const [loading,setLoading]=useState(true),[error,setError]=useState("");
 const [filter,setFilter]=useState(""),[category,setCategory]=useState("All"),[sort,setSort]=useState("featured");
 useEffect(()=>{
  let active=true;
  async function load(){
   try{
    const client=getSupabaseBrowserClient();
    const {data,error:dbError}=await client.from("sybano_sourcing_showcase")
      .select("id,title,category,source_url,origin_label,created_at,reference_market_price,reference_market_vendor,reference_price_checked_at")
      .eq("is_visible",true).order("created_at",{ascending:false}).limit(100);
    if(dbError)throw dbError;
    if(active)setItems((data||[]) as ResearchItem[]);
   }catch{if(active)setError("Research products could not be loaded.")}
   finally{if(active)setLoading(false)}
  }
  void load();return()=>{active=false}
 },[]);
 const keyword=(externalSearch||filter).trim().toLowerCase();
 const categories=useMemo(()=>["All",...Array.from(new Set(items.map(x=>x.category)))],[items]);
 const filtered=useMemo(()=>{
  const list=items.filter(p=>(p.title+" "+p.category+" "+publisher(p)).toLowerCase().includes(keyword)&&(category==="All"||p.category===category));
  if(sort==="az")return [...list].sort((a,b)=>a.title.localeCompare(b.title));
  if(sort==="priced")return [...list].sort((a,b)=>Number(Boolean(b.reference_market_price))-Number(Boolean(a.reference_market_price)));
  return list;
 },[items,keyword,category,sort]);
 if(loading)return <section className="syb-research-showcase" aria-label="Sourced products"><p className="syb-research-state">Loading product gallery…</p></section>;
 if(error)return <section className="syb-research-showcase" aria-label="Sourced products"><p className="syb-research-state" role="alert">{error}</p></section>;
 if(!items.length)return null;
 return <section className="syb-research-showcase" id="sourcing-research" aria-label="Third-party sourcing product gallery">
  <header className="syb-research-heading">
    <div>
      <span className="syb-research-overline">GLOBAL PRODUCT DISCOVERY</span>
      <h2>Explore sourced products <span>({items.length})</span></h2>
      <p>Real product types with retailer references. <strong>These are external sourcing examples, not SYLUTION stock or approved seller offers.</strong> Photos may show a related model; use retailer links to check the exact item.</p>
    </div>
    <span className="syb-research-notlive"><ShieldAlert size={14}/> External research</span>
  </header>
  <nav className="syb-research-category-tabs" aria-label="Browse product categories">
    {categories.map(name=><button type="button" key={name} aria-pressed={category===name} onClick={()=>setCategory(name)}>{name}</button>)}
  </nav>
  <div className="syb-research-toolbar">
    {!externalSearch&&<label className="syb-research-search"><Search size={17}/><input value={filter} onChange={e=>setFilter(e.target.value)} type="search" aria-label="Search sourced products" placeholder="Search sourced products…"/></label>}
    <label className="syb-research-sort"><SlidersHorizontal size={15}/> Sort <select value={sort} onChange={e=>setSort(e.target.value)} aria-label="Sort sourced products"><option value="featured">Recommended</option><option value="priced">With retailer prices</option><option value="az">Name A–Z</option></select></label>
  </div>
  {!filtered.length?<p className="syb-research-state">No products match your search.</p>:<div className="syb-research-grid">
    {filtered.map(item=><article className="syb-research-card" key={item.id}>
      <ResearchPhoto item={item}/>
      <div className="syb-research-card-body">
        <span className="syb-research-supplier">{publisher(item)} <span>· external</span></span>
        <strong title={item.title}>{item.title}</strong>
        <small className="syb-research-card-category">{item.category}</small>
        <span className="syb-research-no-price">{item.reference_market_price??"See supplier price"}</span>
        <span className="syb-research-price-note">{item.reference_market_price?"Retailer reference · 2 Dec 2026":"Current supplier price not verified"}</span>
        {item.source_url?.startsWith("https://")?<a className="syb-research-shop-link" href={item.source_url} target="_blank" rel="noopener noreferrer nofollow" aria-label={"Check third party listing for "+item.title}>{item.reference_market_vendor?"View retailer offer":"Browse supplier source"} <ExternalLink size={13}/></a>:<small>Supplier link unavailable</small>}
      </div>
    </article>)}
  </div>}
  <p className="syb-research-disclaimer"><ShieldAlert size={14}/> Product photos are licensed reference images, not the vendors' sales photos. Third-party prices and availability can change; purchases take place on the external seller website. SYBANO has not verified these 30 sourcing drafts.</p>
 </section>;
}
