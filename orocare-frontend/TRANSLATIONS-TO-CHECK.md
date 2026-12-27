# Translations to check

These are drafts. Please have a native Filipino speaker and a native Bisaya speaker correct them. This list covers all the translated wording on the site. Last matched to the code on 27 Dec 2026.

- Words in `{ }` are filled in by the site: `{service}` is a service and `{facility}` is a facility's short name. Keep them as they are.
- Numbers are examples. The site puts in the real ones.
- `{km}` is a distance and `{place}` is a facility's short name.
- Wording that is in the code but never shown is not listed.
- Changing this file does not change the site. After the check, copy the corrections into the code file named under each heading.

**Still in English only:** facility notes and service tags, the emergency (ER) window, the page footer (except "Privacy notice"), the "Patient page", "Staff Desk" and "Emergency" buttons, and everything on the Staff Desk, including sign-in and Shift handoff.

**Needs a nurse too:** the last section, with the words that show the emergency message.

## Top of the page, filters and crowd levels

Code file: `src/js/patientView.js`

| English | Filipino | Bisaya |
|---|---|---|
| Check before you go. | Alamin bago umalis. | Susiha una ka molakaw. |
| See which clinics and hospitals in Cagayan de Oro are open, how busy they are, and when walk-ins end. | Tingnan kung aling klinika at ospital sa Cagayan de Oro ang bukas, gaano ka-busy, at kung kailan matatapos ang walk-in. | Tan-awa kung asa nga klinika ug ospital sa Cagayan de Oro ang bukas, unsa ka busy, ug kanus-a mahuman ang walk-in. |
| Hospital, area or symptom | Ospital, barangay o sintomas | Ospital, barangay o gibati |
| Search | Hanapin | Pangita |
| Not Busy | Hindi busy | Dili busy |
| Public | Pampubliko | Publiko |
| Private | Pribado | Pribado |
| Showing 3 of 9 facilities | Ipinapakita ang 3 sa 9 na pasilidad | Gipakita ang 3 sa 9 ka pasilidad |
| Reset filters | I-reset | I-reset |
| Updated | Na-update | Gi-update |
| No facilities match your selected service and filters. | Walang pasilidad na tugma sa napiling serbisyo. | Walay pasilidad nga tugma sa imong gipili nga serbisyo. |
| Busy | Busy | Busy |
| Very Busy | Sobrang busy | Busy kaayo |
| Line unknown | Hindi alam ang pila | Wala mahibaloi ang linya |
| 3 of 9 facilities have a service that is not busy now | 3 sa 9 na pasilidad ang may serbisyong hindi busy ngayon | 3 sa 9 ka pasilidad ang adunay serbisyo nga dili busy karon |

## One service at one facility

Code file: `src/js/facility-details.js`

| English | Filipino | Bisaya |
|---|---|---|
| All services at {facility} | Lahat ng serbisyo sa {facility} | Tanang serbisyo sa {facility} |
| Other places with {service} | Ibang lugar na may {service} | Ubang lugar nga adunay {service} |

## City map at the top

Code file: `src/js/finder-text.js`. The last three are read out by screen readers only.

| English | Filipino | Bisaya |
|---|---|---|
| 9 health facilities on the map | 9 pasilidad pangkalusugan ang nasa mapa | 9 ka pasilidad sa panglawas ang naa sa mapa |
| Map of Cagayan de Oro with 9 health facilities | Mapa ng Cagayan de Oro na may 9 pasilidad pangkalusugan | Mapa sa Cagayan de Oro nga adunay 9 ka pasilidad sa panglawas |
| Pause the map animation | Ihinto ang galaw ng mapa | Ihunong ang lihok sa mapa |
| Play the map animation | Ituloy ang galaw ng mapa | Padayona ang lihok sa mapa |

## Today's state

Code file: `src/js/patientView.js`

| English | Filipino | Bisaya |
|---|---|---|
| Confirmed today | Kumpirmado ngayon | Kumpirmado karon |
| Scheduled, not confirmed | Nakaiskedyul, hindi pa kumpirmado | Naka-iskedyul, wala pa makumpirma |
| Not available today | Walang serbisyo ngayon | Walay serbisyo karon |
| Not known today | Hindi pa alam ngayong araw | Wala pa mahibaloi karong adlawa |

## When live status is missing

Code file: `src/js/patientView.js`

| English | Filipino | Bisaya |
|---|---|---|
| Loading live status... | Kinukuha ang live status... | Gikarga ang live status... |
| Live status is not available right now. Call the facility before you go. | Walang live status ngayon. Tumawag sa pasilidad bago ka umalis. | Walay live status karon. Tawag sa pasilidad sa dili pa ka molakaw. |
| Live status is not available right now. You are seeing the last update. Call the facility before you go. | Walang live status ngayon. Ang huling update ang nakikita mo. Tumawag sa pasilidad bago ka umalis. | Walay live status karon. Ang imong nakita mao ang katapusang update. Tawag sa pasilidad sa dili pa ka molakaw. |

## Search help and emergency message

Code file: `src/js/patientView.js`

| English | Filipino | Bisaya |
|---|---|---|
| This may be an emergency | Maaaring emergency ito | Basin emergency kini |
| Call 911 now or go to the nearest ER. | Tumawag agad sa 911 o pumunta sa pinakamalapit na ER. | Tawag dayon sa 911 o adto sa pinakaduol nga ER. |
| Call 911 | Tawagan ang 911 | Tawag sa 911 |
| Show emergency contacts | Ipakita ang emergency contacts | Ipakita ang emergency contacts |
| Do you mean …? | Ito ba ang ibig mong sabihin? | Kini ba imong pasabot? |

## Services

Code file: `src/js/patientView.js`

| English | Filipino | Bisaya |
|---|---|---|
| General Consultation | Konsultasyon | Konsulta |
| Prenatal Care | Prenatal (buntis) | Prenatal (mabdos) |
| Child Vaccination | Bakuna sa bata | Bakuna sa bata |
| Dental | Ngipin (Dental) | Ngipon (Dental) |
| Medicine Refill | Refill ng gamot | Refill sa tambal |
| Lab Tests | Lab test | Lab test |
| Medical Certificate | Medical certificate | Medical certificate |
| Show all facilities | Ipakita lahat ng pasilidad | Ipakita tanang pasilidad |
| View all services | Tingnan lahat ng serbisyo | Tan-awa ang tanang serbisyo |
| Show less | Mas kaunti | Gamay ra |

## What to bring

Code file: `src/js/patientView.js`

| English | Filipino | Bisaya |
|---|---|---|
| What to bring | Mga dadalhin | Unsay dad-on |
| Choose a service to see what to bring. | Pumili ng serbisyo para makita ang dadalhin. | Pilia ang serbisyo aron makita ang dad-on. |
| Requirements differ. Call the facility to confirm. | Iba-iba ang kailangan. Tumawag muna sa pasilidad. | Lahi-lahi ang kinahanglan. Tawag usa sa pasilidad. |
| Valid ID | Valid ID | Valid ID |
| PhilHealth ID, if you have one | PhilHealth ID, kung mayroon | PhilHealth ID, kung naa |
| Your medicines or a list of them | Iyong mga gamot o listahan nito | Imong tambal o lista niini |
| Old test results | Mga lumang resulta ng test | Daan nga resulta sa test |
| Mother and Child Book | Mother and Child Book | Mother and Child Book |
| Past ultrasound and lab results | Mga dating resulta ng ultrasound at lab | Daan nga resulta sa ultrasound ug lab |
| Child's vaccination record or Mother and Child Book | Rekord ng bakuna o Mother and Child Book | Rekord sa bakuna o Mother and Child Book |
| Parent or guardian's valid ID | Valid ID ng magulang o guardian | Valid ID sa ginikanan o guardian |
| A list of your medicines | Listahan ng iyong mga gamot | Lista sa imong tambal |
| Prescription | Reseta | Reseta |
| Medicine box or packet | Kahon o pakete ng gamot | Kahon o pakete sa tambal |
| Doctor's lab request | Lab request mula sa doktor | Lab request gikan sa doktor |
| Ask first if you need to fast | Itanong kung kailangang mag-fasting | Pangutana kung kinahanglan mag-fasting |
| Any form from your school or employer | Form mula sa paaralan o trabaho | Porma gikan sa eskwelahan o trabaho |
| Money for a possible fee | Pambayad kung may bayad | Kwarta kung naay bayad |

## Finder, best match and compare bar (new, 25 Dec 2026)

Code file: `src/js/finder-text.js`. `{a}` and `{b}` are numbers, services or places that the site fills in.

| English | Filipino | Bisaya |
|---|---|---|
| What do you need today? | Ano ang kailangan mo ngayon? | Unsa ang kinahanglan nimo karon? |
| Where are you? | Nasaan ka? | Asa ka karon? |
| Estimate for me | Tantiyahin para sa akin | Banabanaa para nako |
| Other | Iba pa | Uban |
| minutes | minuto | minutos |
| See {a} places | Tingnan ang {a} lugar | Tan-awa ang {a} ka lugar |
| Demo time: | Demo na oras: | Demo nga oras: |
| All places | Lahat ng lugar | Tanang lugar |
| {a} in Cagayan de Oro | {a} sa Cagayan de Oro | {a} sa Cagayan de Oro |
| {a} near {b} | {a} malapit sa {b} | {a} duol sa {b} |
| {a} near you | {a} malapit sa iyo | {a} duol nimo |
| Nearest and least busy first. | Una ang pinakamalapit at hindi gaanong busy. | Una ang pinakaduol ug dili kaayo busy. |
| Nearest first. | Una ang pinakamalapit. | Una ang pinakaduol. |
| Choose a service and use your location to see the best match. | Piliin ang serbisyo at gamitin ang iyong lokasyon para makita ang pinakaangkop na lugar. | Pilia ang serbisyo ug gamita ang imong lokasyon aron makita ang labing angay nga lugar. |
| Best match. | Pinakaangkop. | Labing angay. |
| Not busy, and you would arrive before the cutoff. | Hindi busy, at aabot ka bago ang cutoff. | Dili busy, ug makaabot ka sa wala pa ang cutoff. |
| Busy, but close, and you would arrive before the cutoff. | Busy, pero malapit, at aabot ka bago ang cutoff. | Busy, apan duol, ug makaabot ka sa wala pa ang cutoff. |
| about {a} min | mga {a} min | mga {a} min |
| {a} of {b} services not busy now | {a} sa {b} serbisyo ang hindi busy ngayon | {a} sa {b} ka serbisyo ang dili busy karon |
| Cutoff | Cutoff | Cutoff |
| Walk in before | Pumunta bago ang | Adto sa wala pa ang |
| Walk-ins ended | Tapos na ang walk-in | Nahuman na ang walk-in |
| You may miss the cutoff | Baka hindi ka umabot sa cutoff | Basin dili ka makaabot sa cutoff |
| Call to confirm the cutoff | Tumawag para makasiguro sa cutoff | Tawag aron masiguro ang cutoff |
| Directions | Direksyon | Direksyon |
| Hide details | Itago ang detalye | Tagoa ang detalye |
| Compare | Ikumpara | Itandi |
| Clear | Alisin | Tangtanga |
| These two places have no service in common. | Walang parehong serbisyo ang dalawang lugar na ito. | Walay parehas nga serbisyo kining duha ka lugar. |

## Facility cards

Code file: `src/js/patientView.js`

| English | Filipino | Bisaya |
|---|---|---|
| Closed for walk-ins today | Sarado na sa walk-in ngayong araw | Sirado na sa walk-in karong adlawa |
| Emergency room open 24/7 | Bukas ang ER 24/7 | Bukas ang ER 24/7 |
| Doctor in today | May doktor ngayon | Naay doktor karon |
| No doctor today | Walang doktor ngayon | Walay doktor karon |
| Doctor not confirmed today, call to ask | Hindi pa kumpirmado ang doktor ngayon, tumawag para magtanong | Wala pa makumpirma ang doktor karon, tawag aron mangutana |
| Private, fees apply | Pribado, may bayad | Pribado, adunay bayad |
| Call | Tawagan | Tawag |
| See details | Tingnan ang detalye | Tan-awa ang detalye |
| Get directions | Paano pumunta | Unsaon pag-adto |
| Line and walk-in cutoff | Pila at cutoff ng walk-in | Linya ug cutoff sa walk-in |
| Closed today | Sarado na | Sirado na |
| Too late to arrive | Hindi na aabot | Dili na maabtan |
| Call to confirm | Tumawag para makasiguro | Tawag aron masiguro |

## Try another place

Code file: `src/js/patientView.js`

| English | Filipino | Bisaya |
|---|---|---|
| Try another place | Subukan ang ibang lugar | Sulayi ang laing lugar |
| about {km} km from you | mga {km} km mula sa iyo | mga {km} km gikan nimo |
| about {km} km from {place} | mga {km} km mula sa {place} | mga {km} km gikan sa {place} |
| See this place | Tingnan ang lugar na ito | Tan-awa kini nga lugar |

## Visit summary (the saved text file)

Code file: `src/js/patientView.js`

| English | Filipino | Bisaya |
|---|---|---|
| Save visit summary | I-save ang buod ng pagbisita | I-save ang summary sa bisita |
| OroCare visit summary | Buod ng pagbisita sa OroCare | Summary sa bisita sa OroCare |
| Facility | Pasilidad | Pasilidad |
| Address | Address | Adres |
| Phone | Telepono | Telepono |
| Service | Serbisyo | Serbisyo |
| no service chosen | walang piniling serbisyo | walay gipili nga serbisyo |
| Today | Ngayong araw | Karong adlawa |
| Line | Pila | Linya |
| Walk-in cutoff | Cutoff ng walk-in | Cutoff sa walk-in |
| Updated | Na-update | Gi-update |
| not updated yet | hindi pa na-update | wala pa ma-update |
| Saved | Na-save | Gi-save |
| Sample data for the beta. Do not use it to decide where to go for care. | Sample na datos para sa beta. Huwag itong gamitin sa pagpili kung saan magpapagamot. | Sampol nga datos para sa beta. Ayaw kini gamita sa pagpili kung asa magpatambal. |
| Call to confirm before you travel. This file does not update. | Tumawag para makasiguro bago bumiyahe. Hindi naa-update ang file na ito. | Tawag aron masiguro sa dili pa mobiyahe. Dili ma-update kini nga file. |

## How to book

Code file: `src/js/patientView.js`

| English | Filipino | Bisaya |
|---|---|---|
| How to book | Paano mag-book | Unsaon pag-book |
| Call to arrange a visit. | Tumawag para mag-iskedyul ng pagbisita. | Tawag aron magpa-iskedyul og bisita. |
| Walk in at the outpatient desk (OPD). | Pumunta nang direkta sa outpatient desk (OPD). | Adto diretso sa outpatient desk (OPD). |
| Booking details not confirmed yet. | Hindi pa kumpirmado kung paano mag-book. | Wala pa makumpirma kung unsaon pag-book. |
| No confirmed number. | Walang kumpirmadong numero. | Walay kumpirmadong numero. |
| Call | Tawagan ang | Tawag sa |
| {service} at {facility} | {service} sa {facility} | {service} sa {facility} |
| Find a doctor | Maghanap ng doktor | Pangita og doktor |
| Visit hospital website | Bisitahin ang website ng ospital | Adto sa website sa ospital |
| Visit official website | Bisitahin ang opisyal na website | Adto sa opisyal nga website |
| Other numbers | Iba pang numero | Ubang numero |
| opens in a new tab | magbubukas sa bagong tab | moabli sa bag-ong tab |
| Contact details checked 23 Dec 2026. Call to confirm. | Sinuri ang mga detalye ng contact noong 23 Dis 2026. Tumawag para makasiguro. | Gisusi ang mga detalye sa kontak niadtong 23 Dis 2026. Tawag aron masiguro. |

## Compare places (new wording, 27 Dec 2026)

Code file: `src/js/compare-view.js`

| English | Filipino | Bisaya |
|---|---|---|
| Back to results | Bumalik sa mga resulta | Balik sa mga resulta |
| Demo | Demo | Demo |
| Sample data. Nothing is reserved. Not for care decisions. | Halimbawa lang ito. Walang nakareserba. Hindi para sa mga desisyon sa pagpapagamot. | Pananglitan lang kini. Walay gireserba. Dili para sa mga desisyon sa pagpatambal. |
| Comparing for | Pinaghahambing para sa | Gitandi para sa |
| Change | Palitan | Usba |
| Walk-ins | Walk-in | Walk-in |
| Before | Bago ang | Sa wala pa ang |
| How busy now | Gaano ka-busy ngayon | Unsa ka busy karon |
| Distance | Layo | Gilay-on |
| Type | Uri | Matang |
| Public | Pampubliko | Publiko |
| Private, fees apply | Pribado, may bayad | Pribado, adunay bayad |
| Use your location to see this | Gamitin ang lokasyon mo para makita | Gamita ang imong lokasyon aron makita |
| Go or call | Pumunta o tumawag | Adto o tawag |
| Directions | Direksyon | Direksyon |
| Calls go to the (name). | Ang tawag ay mapupunta sa (name). | Ang tawag moadto sa (name). |
| Facility | Pasilidad | Pasilidad |
| Doctor today | Doktor ngayon | Doktor karon |
| Call | Tawagan | Tawag |
| Walk-ins closed for today | Sarado na ang walk-in ngayong araw | Sirado na ang walk-in karong adlawa |
| Not available today | Walang serbisyo ngayon | Walay serbisyo karon |
| Call to confirm the cutoff | Tumawag para makasiguro sa cutoff | Tawag aron masiguro ang cutoff |
| Updated | Na-update | Gi-update |
| Yes | Oo | Oo |
| No | Wala | Wala |
| Not confirmed | Hindi pa kumpirmado | Wala pa makumpirma |
| No confirmed number | Walang kumpirmadong numero | Walay kumpirmadong numero |
| When you call, ask | Kapag tumawag ka, itanong | Kung motawag ka, ipangutana |
| “Will you still take walk-ins when I arrive? What should I bring?” | “Tumatanggap pa ba kayo ng walk-in pagdating ko? Ano ang kailangan kong dalhin?” | “Modawat pa ba mo og walk-in inig-abot nako? Unsa ang akong dad-on?” |
| A printout cannot update. Recheck before traveling. | Hindi naa-update ang naka-print. Suriin muli bago bumiyahe. | Dili ma-update ang giprinta. Susiha pag-usab sa dili pa mobiyahe. |
| Print for family | I-print para sa pamilya | I-print para sa pamilya |
| Printed | Na-print | Giprinta |
| Compare | Ikumpara | Itandi |
| Pick 1 more place | Pumili ng 1 pang lugar | Pili og 1 pa ka lugar |
| 2 places picked. Press Compare. | 2 lugar ang napili. Pindutin ang Ikumpara. | 2 ka lugar ang napili. Pinduta ang Itandi. |
| You can compare 2 places. Remove one first. | 2 lugar lang ang maikukumpara. Alisin muna ang isa. | 2 ra ka lugar ang matandi. Kuhaa una ang usa. |
| Remove | Alisin | Kuhaa |
| Clear all | Alisin lahat | Kuhaa tanan |

## Time since an update

Code file: `src/js/time-ago.js`

| English | Filipino | Bisaya |
|---|---|---|
| just now | ngayon lang | karon lang |
| 1 minute ago | 1 minuto ang nakalipas | 1 ka minuto na ang milabay |
| 8 minutes ago | 8 minuto ang nakalipas | 8 ka minuto na ang milabay |
| 1 hour ago | 1 oras ang nakalipas | 1 ka oras na ang milabay |
| 2 hours ago | 2 oras ang nakalipas | 2 ka oras na ang milabay |

## Your location (`src/js/nearby-section.js`)

| English | Filipino | Bisaya |
|---|---|---|
| Use my location | Gamitin ang lokasyon ko | Gamita ang akong lokasyon |
| Now choose a service to see the best match. | Pumili ngayon ng serbisyo para makita ang pinakaangkop na lugar. | Pagpili karon og serbisyo aron makita ang labing angay nga lugar. |
| Finding your location... | Hinahanap ang iyong lokasyon... | Gipangita ang imong lokasyon... |
| Location is turned off for this site. Turn it on in your browser, then try again. You can still see all the places below. | Hindi pinayagan ang lokasyon para sa site na ito. I-on ito sa iyong browser, saka subukan ulit. Makikita mo pa rin ang lahat ng lugar sa ibaba. | Wala gitugotan ang lokasyon para ani nga site. I-on kini sa imong browser, unya sulayi pag-usab. Makita gihapon nimo ang tanang lugar sa ubos. |
| We could not find your location. Try again. You can still see all the places below. | Hindi namin mahanap ang iyong lokasyon. Subukan ulit. Makikita mo pa rin ang lahat ng lugar sa ibaba. | Wala namo makit-i ang imong lokasyon. Sulayi pag-usab. Makita gihapon nimo ang tanang lugar sa ubos. |
| My location | Lokasyon ko | Akong lokasyon |
| We cannot suggest a place while live status is not available. | Hindi kami makapagmungkahi ng lugar habang walang live status. | Dili kami makasugyot og lugar samtang walay live status. |
| No suitable place found near you right now. See the list below, or call a facility to ask. | Walang angkop na lugar na malapit sa iyo ngayon. Tingnan ang listahan sa ibaba, o tumawag sa pasilidad para magtanong. | Walay angay nga lugar duol nimo karon. Tan-awa ang listahan sa ubos, o tawag sa pasilidad aron mangutana. |
| Walk in before | Pumunta bago ang | Adto sa wala pa ang |
| Private, fees apply | Pribado, may bayad | Pribado, adunay bayad |
| This is for non-emergency visits. In an emergency, call 911 or go to the nearest ER. | Para ito sa mga pagbisitang hindi emergency. Kung emergency, tumawag sa 911 o pumunta sa pinakamalapit na ER. | Para kini sa mga bisita nga dili emergency. Kung emergency, tawag sa 911 o adto sa pinakaduol nga ER. |
| OroCare does not save your location. It is sent to Google Maps when you open a map. | Hindi sine-save ng OroCare ang iyong lokasyon. Ipinapadala ito sa Google Maps kapag nagbukas ka ng mapa. | Dili i-save sa OroCare ang imong lokasyon. Ipadala kini sa Google Maps kung moabli ka og mapa. |

## Directions map (`src/js/route-map.js`)

| English | Filipino | Bisaya |
|---|---|---|
| Way to (name) | Daan papunta sa (name) | Dalan padulong sa (name) |
| Close | Isara | Isira |
| Google map to (name) | Google map papunta sa (name) | Google map padulong sa (name) |
| Loading the map... | Kinukuha ang mapa... | Gikuha ang mapa... |
| Map not showing? Tap Start in Google Maps. | Hindi lumalabas ang mapa? Pindutin ang Simulan sa Google Maps. | Wala mogawas ang mapa? Pinduta ang Sugdi sa Google Maps. |
| About (number) km away | Mga (number) km ang layo | Mga (number) km ang gilay-on |
| about (number) km | mga (number) km | mga (number) km |
| Share your location to see the way there. | Ibahagi ang iyong lokasyon para makita ang daan. | Ipaambit ang imong lokasyon aron makita ang dalan. |
| Use my location | Gamitin ang lokasyon ko | Gamita ang akong lokasyon |
| My location | Lokasyon ko | Akong lokasyon |
| Finding your location... | Hinahanap ang iyong lokasyon... | Gipangita ang imong lokasyon... |
| Location is turned off for this site. You can still tap Start in Google Maps. | Hindi pinayagan ang lokasyon para sa site na ito. Pwede mo pa ring pindutin ang Simulan sa Google Maps. | Wala gitugotan ang lokasyon para ani nga site. Pwede gihapon nimo pinduton ang Sugdi sa Google Maps. |
| We could not find your location. You can still tap Start in Google Maps. | Hindi namin mahanap ang iyong lokasyon. Pwede mo pa ring pindutin ang Simulan sa Google Maps. | Wala namo makit-i ang imong lokasyon. Pwede gihapon nimo pinduton ang Sugdi sa Google Maps. |
| Start in Google Maps | Simulan sa Google Maps | Sugdi sa Google Maps |
| opens in a new tab | magbubukas sa bagong tab | moabli sa bag-ong tab |
| Call | Tawagan | Tawag |

## Beta banner and privacy notice

Code file: `src/js/privacy-notice.js`

A lawyer must review the English first. Translate again if it changes.

| English | Filipino | Bisaya |
|---|---|---|
| Beta with sample data. Do not use it to decide where to go for care. | Beta ito na may sample na datos. Huwag itong gamitin sa pagpili kung saan magpapagamot. | Beta kini nga adunay sampol nga datos. Ayaw kini gamita sa pagpili kung asa magpatambal. |
| Privacy notice | Paunawa sa privacy | Pahibalo sa privacy |
| Close | Isara | Isira |
| OroCare does not ask for your name or contact details. | Hindi hinihingi ng OroCare ang iyong pangalan o contact details. | Ang OroCare dili mangayo sa imong ngalan o contact details. |
| What you type in the search box stays in your browser and is not saved. | Ang tina-type mo sa search box ay nananatili sa iyong browser at hindi sine-save. | Ang imong gi-type sa search box magpabilin sa imong browser ug dili i-save. |
| If you share your location, it is used only to show where you are and sort nearby places. OroCare does not save it. Opening a map sends it to Google Maps. | Kung ibabahagi mo ang iyong lokasyon, gagamitin lang ito para ipakita kung nasaan ka at ayusin ang mga kalapit na lugar. Hindi ito sine-save ng OroCare. Kapag nagbukas ka ng mapa, ipapadala ito sa Google Maps. | Kung imong ipaambit ang imong lokasyon, gamiton lang kini sa pagpakita kung asa ka ug sa paghan-ay sa duol nga mga lugar. Dili kini i-save sa OroCare. Kung moabli ka og mapa, ipadala kini sa Google Maps. |
| Opening Google Maps, a facility's website, Facebook page or a phone link takes you out of OroCare. They have their own privacy rules. | Kapag binuksan mo ang Google Maps, website ng pasilidad, Facebook page o link sa telepono, lalabas ka sa OroCare. May sarili silang mga patakaran sa privacy. | Kung moabli ka sa Google Maps, website sa pasilidad, Facebook page o link sa telepono, mogawas ka sa OroCare. Aduna silay kaugalingong mga lagda sa privacy. |
| A saved visit summary or a printed comparison can reveal the health service you chose. Keep it private. | Maaaring makita sa na-save na buod ng pagbisita o naka-print na paghahambing ang serbisyong pangkalusugan na pinili mo. Panatilihin itong pribado. | Ang na-save nga summary sa bisita o giimprinta nga pagtandi mahimong magpakita sa serbisyo sa panglawas nga imong gipili. Ayaw kini ipakita sa uban. |
| Staff accounts store a name, a work email and a record of the changes they make. | Ang mga account ng staff ay nagtatago ng pangalan, email sa trabaho at talaan ng mga pagbabagong ginawa nila. | Ang mga account sa staff nagtipig og ngalan, email sa trabaho ug rekord sa mga kausaban nga ilang gihimo. |
| Statuses can change after you check. Call the facility before you travel. In an emergency, call 911. | Maaaring magbago ang status pagkatapos mong tumingin. Tawagan ang pasilidad bago bumiyahe. Kung emergency, tumawag sa 911. | Mahimong mausab ang status human nimo kini tan-awa. Tawagi ang pasilidad sa dili pa ka molakaw. Kung emerhensya, tawag sa 911. |
| Draft notice for the pilot. It still needs a legal review. | Draft pa ang paunawang ito para sa pilot. Kailangan pa itong suriin ng abogado. | Draft pa kini nga pahibalo para sa pilot. Kinahanglan pa kini susihon sa abogado. |

## Emergency words: a nurse must review these

Code file: `src/js/phrase-search.js`

When a patient types one of these in the search box, the site shows "This may be an emergency" and a button to call 911. The lists are drafts written by AI. No nurse has checked them.

**Please check:**

- Nurse: is a danger sign missing? Would any of these show the message too often?
- Native speakers: is this how people really write it? Is a common spelling missing?
- The words that suggest a service, such as Dental or Prenatal Care, need the same check. They are in the same code file, under "Services".
- The example phrases used for testing are in `server/phrases.js`. They need the same check.

**How to read the lists:**

- `*` means any letters can be there. `bleed*` also finds "bleeding".
- "One of" means one word or phrase is enough.
- "Together" means one word from each part, in any order. A `+` sits between the parts.
- A name in capitals, such as **PAIN**, is a shared list. The shared lists come first.
- Capitals, accents, hyphens, double letters and some spellings (o/u, e/i, c/k, v/b, ph/f, z/s) already count as the same.

### Shared lists

- **NOT**: `not, no, cant, cannot, can not, wont, doesnt, isnt, didnt, stopped, unable, dili, dli, di, d, wala, walay, way, hindi, hnd, hndi, hinde, walang, ayaw, ayoko, ayokong, tumigil, huminto, mihunong`
- **CANT**: `cant, cannot, can not, couldnt, unable, not able, stopped, dili, dli, di, hindi, hnd, hndi`
- **HARD**: `hard, hardly, difficult*, trouble, struggl*, short, shortness, labored, lisod, *lisod, lisdan, naglisod, hrap, *hirap*, kapos, kinakapos, hubak, hutoy, kulang, paspas, mabilis`
- **SEVERE**: `severe*, extreme*, unbearable, worst, terrible, grabe*, kusog, sobra, sobrang, matindi, matinding, malala, malalang, dili maagwanta, di makaya, dili makaya, hindi makayanan`
- **VERY**: `kaayo, kaau, kayo, very, so much, really bad`
- **PAIN**: `*sakit*, skit, pain, pains, painful*, hurt, hurts, hurting, ache, aches, aching, *kirot*`
- **BLEED**: `bleed*, nagdugo, gidugo, gadugo, nidugo, midugo, pagdugo, dinugo, dinudugo, dumudugo, *durugo, duguan, nagdudugo`
- **NOT_STOPPING**: `nonstop, non stop, wont stop, not stopping, not stop, doesnt stop, cant stop, hunong, muhunong, mohunong, maundang, muundang, maampat, tumitigil, tumigil, tigil, huminto, humihinto, hinto`
- **A_LOT**: `daghan*, daming, marami, maraming, kusog, grabe*, malakas`
- **SWOLLEN**: `swell*, swollen, *hubag, maga, namaga, namamaga, pamamaga, nangamaga`
- **BABY**: `baby, babies, bb, bby, sanggol, bata, batang, infant, newborn, toddler, child, kid, son, daughter, anak, masuso`
- **PREGNANT**: `pregnan*, preggy, preggo, buntis*, *buntis, bntis, mabdos, *mabdos, buros, *buros, nagdadalang tao, expecting a baby`
- **BELLY**: `tiyan, tyan, tian, puson, pus on, belly, stomach, tummy, abdomen, abdominal, cramp*`
- **FACE**: `face, nawong, mukha, muka, mouth, bibig, baba`
- **THROAT**: `throat, lalamunan, tutunlan, tilaukan`
- **MOVE**: `move, moving, makalihok, mulihok, nalihok, galihok, naglihok, lihok, makagalaw, gumagalaw, magalaw, gumalaw, makakilos, maigalaw, malihok`
- **BITE**: `bite, bites, bit me, bit my, bit him, bit her, got bit, bitten, *kagat*, paak, gipaak, napaak, mapaak, kapaak, *tuklaw*`
- **MEDICINE**: `medicine*, medication*, meds, med, tablet*, tabletas, pills, capsule*, gamot, gmot, tambal, tmbal, paracetamol, biogesic`
- **SWALLOW**: `drank, drink, drunk, swallow*, ate a, ate the, ate some, ate too, eaten, ingest*, took, taken, *inom*, *tulon*, *lunok*, *laklak*, nakakain, kumain, nakakaon, nikaon, nakaon, *tumar*`

### Asked for urgent help

- One of: `emergency, emerhensya, emergensya, ambulance, ambulansya, dying, naghihingalo, himalatyon, mamamatay na, mamatay na`

### Chest pain

- One of: `heart attack, atake sa puso, atake sa kasingkasing, inatake, giatake, chest pressure, pressure in my chest, pressure on my chest`
- Together: **PAIN** or `tight*, squeez*, heavy, gipiit, napiit, piit, gipislit, nakadagan, gidat ugan, nadat ugan, *ipit, *sikip*, *nikip*, *huot*, guot, mabigat, bug at, crushing` + `chest, dughan, dibdib, dib dib, heart, puso, kasingkasing`

### Trouble breathing

- One of: `gasping*, dmakahinga, breathless, out of breath, suffocat*, asthma attack, atake sa hika, atake ng hika, inaatake ng hika, gihubak, gihutoy, hinihingal, hinahapo, gihapo, *hangos`
- Together: **NOT** or **HARD** + `breath*, *ginhaw*, *hininga, hinga, huminga, humihinga, makahinga, mkahinga, makhinga, makakahinga, nakakahinga, nakahinga, paghinga`

### Stroke signs

- One of: `stroke, istrok, naistrok, nastroke, gistroke, slurred, slurring, paralyz*, paralis*, face droop*`
- Together: **FACE** + `droop*, crooked, numb, kiwi, nakiwi, hiwi, nahiwi, *ngiwi, tabingi, tumabingi, manhid, namamanhid`
- Together: `one side, half, kalahati, kalahating, pikas, katunga, kabilang` + `numb*, weak*, *manhid*, nanghina, nanghihina, maluya, luya, naluya, binhod, mibinhod`
- Together: **CANT** + **MOVE** or `speak, talk, makasulti, kasulti, makatingog, makapagsalita, makasalita`
- Together: `bulol, nabulol, nabubulol, utal, nautal` + `bigla*, suddenly, kalit`

### Unconscious

- One of: `unconscious*, unresponsive, passed out, pass out, faint, fainted, collapsed, blacked out, bumagsak, natumba ug, hinimatay, *himatay*, *kuyap*, nawalan ng malay, nawad an sa panimuot`
- Together: **NOT** + `conscious, responding, respond, malay, panimuot, wake, waking, magising, nagigising, gumising, gumigising, momata, makamata, nagmata, magmata, mapukaw, tumutugon, sumasagot, mutubag, motubag, gatubag, nitubag`

### Seizure

- One of: `seizure*, convuls*, *kombuls*, *kisay*, *ngisay*, patol, gipatol, nagpatol, gapatol, having fits, having a fit, nangisog, ninigas, naninigas, gikumbulsyon`
- Together: `mata, eyes` + `tumitirik, tumirik, nakatirik, puti na, namuti, mitutok, rolled back, rolling back`
- Together: `shaking, *nginig, *ngurog` + **NOT** or **SEVERE** or `uncontrollabl*`

### Heavy bleeding

- One of: `hemorrhag*, losing blood, lost a lot of blood, lots of blood, so much blood, too much blood, a lot of blood, blood everywhere, in blood, naliligo sa dugo, vomit* blood, throwing up blood, cough* blood, cough* up blood`
- Together: **BLEED** + **SEVERE** or **VERY** or **A_LOT** or **NOT_STOPPING** or `heavy, heavily, lots, lot`
- Together: `dugo` + **A_LOT** or **NOT_STOPPING**
- Together: `blood` + **NOT_STOPPING**
- Together: `dugo` + `*suka, ubo, giubo, gaubo, inuubo, umuubo`

### Pregnancy danger

- Together: **PREGNANT** + **BLEED** or `spotting, may dugo, naay dugo, may lumabas na dugo, nigawas nga dugo, gigawsan og dugo, seeing blood, blood clot*, blood coming, there is blood, some blood`
- Together: **PREGNANT** + **PAIN** + **BELLY** or **SEVERE**
- Together: **PREGNANT** + **NOT** + **MOVE**
- Together: **PREGNANT** + `blurred, blurry, malabo, nanlalabo, hanap ang panan aw, hanap akong panan aw, cramp*, hilab, humihilab, naghilab`

### Labor

- One of: `in labor, contraction*, water broke, water has broken, giving birth now, panubigan, manganganak na, manganak na, nanganganak na, nanganak na, mianak na, cord is out, baby is coming, nagbati na, *labor na`

### Poisoning

- One of: `poison*, overdos*, over dose*, nalason, nakalason, na od, nahilo sa pagkaon, nahilo sa kinaon`
- Together: **SWALLOW** + `lason, hilo, makahilo, bleach, zonrox, clorox, muriatic, kerosene, gaas, gasolina, gasoline, petrolyo, pesticide*, insecticide*, cleaner, lysol, racumin, baygon, thinner, battery, batteries, baterya, chemical*, kemikal, detergent, sabon, domex, acid, asido, isopropyl, rubbing alcohol`
- Together: **SWALLOW** + **MEDICINE** + `too many, too much, daghan*, sobra, sobrang, napadami, napadaghan, marami, maraming, ang daming, daming, bottle, banig, lots, a lot`

### Swallowed object

- Together: `swallow*, *tulon*, *lunok*` + `coin, coins, sinsilyo, barya, magnet*, lansang, pako, needle, dagom`

### Severe allergy

- One of: `anaphyla*, allergic reaction`
- Together: `*allerg*, *alerhi*, alerdyi*` + **SEVERE** or **VERY**
- Together: **SWOLLEN** or `closing` + **THROAT** or `face, nawong, mukha, lip, lips, labi, ngabil, tongue, dila`

### Accident

- One of: `accident*, *aksidente*, disgrasya, nadisgrasya, nabangga*, nakabangga, banggaan, nagbangga, *bundol*, *sagasa*, naligsan, naligis, naligsa, car crash, crashed, hit by a*, run over, *semplang, gunshot, been shot, got shot, stabbed, nasaksak, sinaksak, gidunggab, nadunggaban, nabaril, binaril, gipusil, napusilan, head injury`
- Together: `naputol, naputlan, cut off, severed` + `daliri, tudlo, kamay, kamot, paa, tiil, finger*, hand, foot, arm, leg`
- Together: `fell, fallen, nahulog, nalaglag, nahagbong, natagak` + **BABY** or `stairs, roof, tree, ladder, height, building, motor, motorcycle, hagdan*, bubong, atop, puno, kahoy, punoan`
- Together: `ulo, head` + `nabagok, nauntog, naigo, nabuak, nabasag, hit, injured, nakabangga, nabunalan`
- Together: `bone, buto, bukog` + `broke, broken, nabali, bali, nabuak, sticking`
- Together: `wound, cut, gash, samad, sugat, hiwa` + **SEVERE** or `deep, malalim, lawom, lalom`

### Firecracker

- One of: `naputukan*, naputokan*, nabuthan*, nabutohan*, naboom*`
- Together: `firecracker*, firework*, paputok, labintador, kwitis, piccolo` + **BLEED** or `injur*, hurt, hit, wound*, burn*, exploded, nasugatan, sugat, nasamdan, samad, napaso, nasunog, natamaan, naigo, tinamaan, sumabog, mibuto, nibuto, hand, kamay, kamot, eye, eyes, mata, face, mukha, nawong`

### Burn

- One of: `burned, burnt, scald*, nasunog*, *lapnos*, third degree`
- Together: `burn, burns, napaso, paso, nabukalan` + **SEVERE** or **VERY** or `face, nawong, mukha, boiling, hot water, hot oil, kumukulo*, gabukal, nagbukal, init nga tubig, mainit na tubig, mantika`
- Together: `napaso, nabukalan` + **BABY**

### Suicidal intent

- One of: `suicid*, kill myself, end my life, ending my life, end it all, take my own life, better off dead, want to die, wants to die, wanna die, wish i was dead, dont want to live, not want to live, no reason to live, unalive, self harm, hurt myself, harm myself, magpakamatay, magpapakamatay, nagpakamatay, magpatiwakal, maghikog, naghikog, hikog, saktan ang sarili*, laslas, naglaslas, maglaslas, tapusin ang buhay, tapusin na ang buhay, taposon ang akong kinabuhi, tapuson akong kinabuhi`
- Together: `gusto, gustong` + `mamatay, matay, patay`
- Together: **NOT** + `mabuhay, mabuhi`

### Choking

- One of: `choke, chokes, choked, choking, *bulunan, *bilaukan, *tuk an, natukan, nabilaran`
- Together: `stuck, bumara, nakabara, nabara, nasangit, nabikil, blocked` + **THROAT**

### Drowning

- One of: `drown*, *lunod, nalumos, nalumsan, malumos`

### Electric shock

- One of: `electrocut*, electric shock, electrical shock, *kuryente, *kuryentehan, naground`

### Baby in danger

- Together: **BABY** + `blue, bluish, asul, nangingitim, nangitim, nangitom, limp, malata, lupaypay, lantay`

### Snake bite

- Together: **BITE** + `snake, bitin, halas, ahas, cobra`

### Bite with danger signs

- Together: **BITE** + **BLEED** or **SEVERE** or **FACE** or **SWOLLEN** or `neck, leeg, liog, deep, malalim, lawom`
- One of: `foaming, bumubula ang bibig, nagbula ang baba`

## Added 25 Dec 2026: simpler list, details panel and compare table

These replace older wording above for the same places on the site.

| English | Filipino | Bisaya |
|---|---|---|
| Best match for you | Pinakaangkop sa iyo | Labing angay nimo |
| Details | Detalye | Detalye |
| Cancel | Kanselahin | Kanselahon |
| 9 places | 9 lugar | 9 ka lugar |
| Show all 9 places | Ipakita lahat ng 9 lugar | Ipakita ang tanang 9 ka lugar |
| In an emergency, call 911. OroCare does not save your location. | Kung emergency, tumawag sa 911. Hindi sine-save ng OroCare ang iyong lokasyon. | Kung emergency, tawag sa 911. Dili i-save sa OroCare ang imong lokasyon. |
| All services today | Lahat ng serbisyo ngayong araw | Tanang serbisyo karong adlawa |
| Booking | Pag-book | Pag-book |
| Oldest update: | Pinakalumang update: | Pinakakaraan nga update: |
| Enter your minutes to each place, with waiting and walking. | Ilagay ang iyong minuto papunta sa bawat lugar, kasama ang paghihintay at paglalakad. | Ibutang ang imong minuto padulong sa matag lugar, apil ang paghulat ug paglakaw. |
| Sample data. Nothing is reserved. Not for care decisions. | Halimbawa lang ito. Walang nakareserba. Hindi para sa mga desisyon sa pagpapagamot. | Pananglitan lang kini. Walay gireserba. Dili para sa mga desisyon sa pagpatambal. |
| Doctor today | Doktor ngayon | Doktor karon |
| Not confirmed | Hindi pa kumpirmado | Wala pa makumpirma |
| “Will you still take walk-ins when I arrive? What should I bring?” | “Tumatanggap pa ba kayo ng walk-in pagdating ko? Ano ang kailangan kong dalhin?” | “Modawat pa ba mo og walk-in inig-abot nako? Unsa ang akong dad-on?” |
| Will you make it? | Aabot ka ba? | Makaabot ba ka? |
| Walk-in cutoff | Cutoff ng walk-in | Cutoff sa walk-in |
| Call | Tawagan | Tawag |
| How busy now | Gaano ka-busy ngayon | Unsa ka busy karon |
| Closed | Sarado na | Sirado na |
| Not today | Wala ngayon | Wala karon |
| Not confirmed | Di pa sigurado | Wala pa masiguro |
| Unknown | Hindi alam | Wala mahibaloi |
| Vaccination | Bakuna | Bakuna |
| Dental | Ngipin | Ngipon |
| Refill | Gamot | Tambal |
| Choose a service and use your location. The best place to go shows here. | Piliin ang serbisyo at gamitin ang iyong lokasyon. Dito lalabas ang pinakamagandang puntahan. | Pilia ang serbisyo ug gamita ang imong lokasyon. Dinhi mogawas ang labing maayong adtoan. |
| Now choose a service above. | Pumili ngayon ng serbisyo sa itaas. | Pilia karon ang serbisyo sa taas. |
| Now use your location to see where to go. | Gamitin ngayon ang iyong lokasyon para makita kung saan pupunta. | Gamita karon ang imong lokasyon aron makita kung asa moadto. |
| Go here now | Dito pumunta ngayon | Adto dinhi karon |
| No good match right now. See the places below, and call before you go. | Walang magandang tugma ngayon. Tingnan ang mga lugar sa ibaba, at tumawag muna bago umalis. | Walay haom kaayo karon. Tan-awa ang mga lugar sa ubos, ug tawag una sa dili pa molakaw. |
| Can go now | Pwede nang puntahan ngayon | Pwede nang adtoan karon |
| Call first | Tumawag muna | Tawag una |
| Too late or not available | Huli na o walang serbisyo | Ulahi na o walay serbisyo |
| You are in Carmen | Nasa Carmen ka | Naa ka sa Carmen |
| You are near Carmen | Malapit ka sa Carmen | Duol ka sa Carmen |
| We only found your rough area | Tantiyang lugar mo lang ang nahanap namin | Ang banabana ra sa imong lugar ang among nakita |
| You are outside Cagayan de Oro | Nasa labas ka ng Cagayan de Oro | Naa ka sa gawas sa Cagayan de Oro |
| We found your location | Nahanap na ang iyong lokasyon | Nakita na ang imong lokasyon |
| Accurate to about 40 m. | Mga 40 m ang posibleng pagkakaiba. | Mga 40 m ang posible nga kalainan. |
| This can be off by about 900 m. If it looks wrong, try again, or use a phone. | Maaaring magkamali nang mga 900 m. Kung mali, subukan ulit, o gumamit ng phone. | Mahimong masayop og mga 900 m. Kung dili sakto, sulayi pag-usab, o gamit og telepono. |
| The map could not load. | Hindi ma-load ang mapa. | Wala ma-load ang mapa. |
| You (on the map) | Ikaw | Ikaw |
| See it on Google Maps | Tingnan sa Google Maps | Tan-awa sa Google Maps |
| City centre (on the map) | Sentro ng lungsod | Sentro sa lungsod |

## Added 26 Dec 2026: location only, in the list of one service (`src/js/service-panel.js`)

| English | Filipino | Bisaya |
|---|---|---|
| Share your location to see how far each place is. | Ibahagi ang iyong lokasyon para makita kung gaano kalayo ang bawat lugar. | Ipaambit ang imong lokasyon aron makita kung unsa kalayo ang matag lugar. |

## Added 27 Dec 2026: phone design

Code file: `src/js/patientView.js`

| English | Filipino | Bisaya |
|---|---|---|
| See how busy consultations are before you leave home. | Tingnan kung gaano ka-busy ang konsultasyon bago ka umalis. | Tan-awa kung unsa ka busy ang konsulta sa dili pa ka molakaw. |
| +2 more | +2 pa | +2 pa |

Code file: `src/js/guide.js`

| English | Filipino | Bisaya |
|---|---|---|
| How to use OroCare | Paano gamitin ang OroCare | Unsaon paggamit ang OroCare |
| Previous card | Nakaraang card | Miaging kard |
| Next card | Susunod na card | Sunod nga kard |
| Show me how | Ipakita kung paano | Ipakita kung unsaon |
| Close | Isara | Isira |
| Choose a service | Pumili ng serbisyo | Pili og serbisyo |
| Browse places | Tingnan ang mga lugar | Tan-awa ang mga lugar |
| Opens | Bukas | Abli |
| Cutoff | Cutoff | Cutoff |
| See the line | Tingnan ang pila | Tan-awa ang linya |
| Check how busy a place is before you leave home. | Alamin kung gaano ka-busy ang lugar bago ka umalis. | Susiha kung unsa ka busy ang lugar sa dili pa ka molakaw. |
| Staff at each place update this during the day. | Ang staff ng bawat lugar ang nag-a-update nito sa buong araw. | Ang mga staff sa matag lugar ang mag-update ani sulod sa adlaw. |
| Know the cutoff | Alamin ang cutoff | Hibaloi ang cutoff |
| See when each place stops taking walk-ins. | Tingnan kung kailan tumitigil ang walk-in sa bawat lugar. | Tan-awa kung kanus-a mohunong ang walk-in sa matag lugar. |
| Places stop taking walk-ins before they close. Arrive before the time shown. | Tumitigil ang walk-in bago magsara ang lugar. Dumating bago ang oras na nakalagay. | Mohunong ang walk-in sa dili pa mosira ang lugar. Abot sa dili pa ang oras nga gipakita. |
| Compare places | Ikumpara ang mga lugar | Itandi ang mga lugar |
| Put two places side by side and pick one. | Pagtabihin ang dalawang lugar at pumili ng isa. | Itapad ang duha ka lugar ug pili og usa. |
| In the list of places, tap Compare on two of them. Then tap Compare at the bottom of the screen. | Sa listahan ng mga lugar, pindutin ang Ikumpara sa dalawa. Pagkatapos, pindutin ang Ikumpara sa ibaba ng screen. | Sa lista sa mga lugar, pinduta ang Itandi sa duha niini. Unya pinduta ang Itandi sa ubos sa screen. |
| What to bring | Mga dadalhin | Unsay dad-on |
| Get the list of papers for your visit. | Tingnan ang listahan ng mga papeles para sa iyong pagbisita. | Tan-awa ang lista sa mga papeles para sa imong bisita. |
| Good time to go | Magandang pumunta | Maayo nga moadto |
| Expect to wait | Asahang maghintay | Lagmit maghulat |
| Try another place | Subukan ang ibang lugar | Sulayi ang laing lugar |
