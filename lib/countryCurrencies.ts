import worldCountries from "world-countries";

// ISO country-to-currency mapping from the same dataset used by SYBANO country fields.
// Currency remains editable for cross-border trade and stored per product.
type WorldCountry={cca2:string;name:{common:string};currencies?:Record<string,{name?:string;symbol?:string}>};
const countries=worldCountries as WorldCountry[];
const aliases:Record<string,string>={
 "US":"US","USA":"US","United States":"US","United States of America":"US",
 "AE":"AE","UAE":"AE","United Arab Emirates":"AE",
 "GB":"GB","UK":"GB","United Kingdom":"GB","Great Britain":"GB",
 "TR":"TR","Turkey":"TR","Turkiye":"TR","Türkiye":"TR",
 "Ivory Coast":"CI","Côte d'Ivoire":"CI","Czech Republic":"CZ","Czechia":"CZ"
};
export type CurrencyEntry={code:string;name:string;symbol:string};
const currencyMap=new Map<string,CurrencyEntry>();
for(const country of countries){
 for(const [code,info] of Object.entries(country.currencies||{})){
  if(/^[A-Z]{3}$/.test(code)&&!currencyMap.has(code)){
   currencyMap.set(code,{code,name:info.name||code,symbol:info.symbol||""});
  }
 }
}
export const ALL_CURRENCIES=[...currencyMap.values()].sort((a,b)=>a.name.localeCompare(b.name)||a.code.localeCompare(b.code));
export const POPULAR_CURRENCIES=["USD","EUR","GBP","NGN","CNY","AED","INR","JPY","CAD","AUD"].filter(code=>currencyMap.has(code));
export function getCountryCurrencies(countryName:string):CurrencyEntry[]{
 const name=countryName.trim();
 if(!name)return [];
 const countryCode=aliases[name]||"";
 const country=countries.find(c=>c.cca2===countryCode||c.cca2.toLowerCase()===name.toLowerCase()||c.name.common.toLowerCase()===name.toLowerCase());
 if(!country)return [];
 return Object.keys(country.currencies||{}).map(code=>currencyMap.get(code)).filter((c):c is CurrencyEntry=>Boolean(c));
}
export function getCurrencyLabel(code:string):string{
 const c=currencyMap.get(code);
 return c?c.name+" ("+code+")"+(c.symbol?" · "+c.symbol:""):code;
}
