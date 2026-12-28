# Translations to check

These are drafts. Please have a native Filipino speaker and a native Bisaya speaker correct them. This list covers all the translated wording on the site. The sections added on 27 Dec 2026 are at the end. Older sections were last matched to the code on 26 Dec 2026, so some of their rows, such as those about comparing or "Best match", are not on the site anymore.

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
| See which clinics and hospitals in Cagayan de Oro are open, how busy they are, and when walk-ins end. | Tingnan kung aling klinika at ospital sa Cagayan de Oro ang bukas, gaano ka-busy, at kung kailan natatapos ang walk-in. | Tan-awa kung asa nga klinika ug ospital sa Cagayan de Oro ang bukas, unsa ka busy, ug kanus-a mahuman ang walk-in. |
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
| Not confirmed yet, may change anytime | Hindi pa kumpirmado, maaaring magbago | Wala pa makumpirma, mahimong mausab |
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
| See {a} places | Tingnan ang {a} lugar | Tan-awa ang {a} ka lugar |
| Demo time: | Demo na oras: | Demo nga oras: |
| All places | Lahat ng lugar | Tanang lugar |
| {a} in Cagayan de Oro | {a} sa Cagayan de Oro | {a} sa Cagayan de Oro |
| {a} near you | {a} malapit sa iyo | {a} duol nimo |
| Nearest and least busy first. | Una ang pinakamalapit at hindi gaanong busy. | Una ang pinakaduol ug dili kaayo busy. |
| Nearest first. | Una ang pinakamalapit. | Una ang pinakaduol. |
| Best match. | Pinakaangkop. | Labing angay. |
| Not busy, and you would arrive before the cutoff. | Hindi busy, at aabot ka bago ang cutoff. | Dili busy, ug makaabot ka sa wala pa ang cutoff. |
| Busy, but close, and you would arrive before the cutoff. | Busy, pero malapit, at aabot ka bago ang cutoff. | Busy, apan duol, ug makaabot ka sa wala pa ang cutoff. |
| about {a} min | mga {a} min | mga {a} min |
| {a} of {b} services not busy now | {a} sa {b} serbisyo ang hindi busy ngayon | {a} sa {b} ka serbisyo ang dili busy karon |
| Cutoff | Cutoff | Cutoff |
| Walk in before | Pumunta bago ang | Adto sa wala pa ang |
| Walk-ins ended | Tapos na ang walk-in | Nahuman na ang walk-in |
| Call to confirm the cutoff | Tumawag para makasiguro sa cutoff | Tawag aron masiguro ang cutoff |
| Directions | Direksyon | Direksyon |
| Hide details | Itago ang detalye | Tagoa ang detalye |
| Compare | Ikumpara | Itandi |
| Pick one more place to compare | Pumili ng isa pang lugar na ikukumpara | Pagpili og usa pa ka lugar nga itandi |
| 2 places selected | 2 lugar ang napili | 2 ka lugar ang napili |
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
| Call to confirm | Tumawag para makasiguro | Tawag aron masiguro |

## Try another place

**Not on the site anymore (27 Dec 2026).** No need to check this section.

Code file: `src/js/patientView.js`

| English | Filipino | Bisaya |
|---|---|---|
| Try another place | Subukan ang ibang lugar | Sulayi ang laing lugar |
| about {km} km from you | mga {km} km mula sa iyo | mga {km} km gikan nimo |
| about {km} km from {place} | mga {km} km mula sa {place} | mga {km} km gikan sa {place} |
| See this place | Tingnan ang lugar na ito | Tan-awa kini nga lugar |

## Visit summary (the saved text file)

**Not on the site anymore (27 Dec 2026).** No need to check this section.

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

## Compare trips

**Not on the site anymore (27 Dec 2026).** No need to check this section.

Code file: `src/js/compare-view.js`

| English | Filipino | Bisaya |
|---|---|---|
| Back to results | Bumalik sa mga resulta | Balik sa mga resulta |
| Demo | Demo | Demo |
| Leaving now? Enter your own time to each registration desk, including the wait for a ride, transfers and walking. | Aalis na? Ilagay ang sarili mong oras papunta sa bawat registration desk, kasama ang paghihintay ng sasakyan, paglipat ng sakay, at paglalakad. | Molakaw na? Ibutang ang imong oras padulong sa matag registration desk, apil ang paghulat og sakyanan, pagbalhin og sakay, ug paglakaw. |
| Simulation only. Times are examples. No place is reserved. Do not use for care decisions. | Simulation lang ito. Halimbawa lang ang mga oras. Walang nakareserbang puwesto. Huwag gamitin sa mga desisyon sa pagpapagamot. | Simulation lang kini. Mga pananglitan lang ang oras. Walay gireserba nga lugar. Ayaw gamita sa mga desisyon sa pagpatambal. |
| Facility | Pasilidad | Pasilidad |
| Minutes to this desk | Minuto papunta sa desk | Minuto padulong sa desk |
| min | min | min |
| Health center | Health center | Health center |
| City health office | City health office | City health office |
| Public hospital | Pampublikong ospital | Publikong ospital |
| Private hospital | Pribadong ospital | Pribadong ospital |
| Your arrival | Iyong pagdating | Imong pag-abot |
| tomorrow | bukas | ugma |
| Register before | Magparehistro bago ang | Magparehistro sa wala pa ang |
| How long is your trip? | Gaano katagal ang biyahe mo? | Unsa kadugay imong biyahe? |
| Include transfers. | Isama ang mga paglipat ng sakay. | Iapil ang mga pagbalhin og sakay. |
| You should make it | Aabot ka | Makaabot ra ka |
| 8 min before the cutoff. | 8 min bago ang cutoff. | 8 min sa wala pa ang cutoff. |
| Cutting it close | Gahol sa oras | Hapit na ang cutoff |
| Only 8 min to spare. Call first. | 8 min na lang ang palugit. Tumawag muna. | 8 min na lang ang sobra. Tawag usa. |
| You may miss the cutoff | Baka hindi ka umabot sa cutoff | Basin dili ka makaabot sa cutoff |
| You would arrive right at the cutoff. Call first. | Darating ka sa mismong cutoff. Tumawag muna. | Moabot ka sa mismong cutoff. Tawag usa. |
| You would arrive 8 min late. Call first. | Mahuhuli ka nang 8 min. Tumawag muna. | Moabot ka nga ulahi og 8 min. Tawag usa. |
| Walk-ins closed for today | Sarado na ang walk-in ngayong araw | Sirado na ang walk-in karong adlawa |
| Call to ask about tomorrow. | Tumawag para magtanong tungkol sa bukas. | Tawag aron mangutana bahin sa ugma. |
| Not available today | Walang serbisyo ngayon | Walay serbisyo karon |
| Call to ask about another day. | Tumawag para magtanong tungkol sa ibang araw. | Tawag aron mangutana bahin sa laing adlaw. |
| Call to confirm the cutoff | Tumawag para makasiguro sa cutoff | Tawag aron masiguro ang cutoff |
| Service ends | Tapos ng serbisyo | Mahuman ang serbisyo |
| Updated | Na-update | Gi-update |
| Today | Ngayong araw | Karong adlawa |
| Line | Pila | Linya |
| Doctor in today | May doktor ngayon | Naay doktor karon |
| Not confirmed, call to ask | Hindi pa kumpirmado, tumawag para magtanong | Wala pa makumpirma, tawag aron mangutana |
| Yes | Oo | Oo |
| No | Wala | Wala |
| Recheck by | Suriin muli bago ang | Susiha pag-usab sa dili pa |
| Call to confirm | Tumawag para makasiguro | Tawag aron masiguro |
| No confirmed number | Walang kumpirmadong numero | Walay kumpirmadong numero |
| Ask the desk | Magtanong sa desk | Pangutana sa desk |
| “Are you still accepting walk-ins for this service when I arrive? What do I need to bring?” | “Tumatanggap pa ba kayo ng walk-in para sa serbisyong ito pagdating ko? Ano ang kailangan kong dalhin?” | “Modawat pa ba mo og walk-in para ani nga serbisyo inig-abot nako? Unsa ang akong dad-on?” |
| A printout cannot update. Recheck before traveling. | Hindi naa-update ang naka-print. Suriin muli bago bumiyahe. | Dili ma-update ang giprinta. Susiha pag-usab sa dili pa mobiyahe. |
| Print for family | I-print para sa pamilya | I-print para sa pamilya |
| Printed | Na-print | Giprinta |

## Time since an update

Code file: `src/js/time-ago.js`. The patient page now uses the short form, under "Added 27 Dec 2026" below. Only "just now" is still the same.

| English | Filipino | Bisaya |
|---|---|---|
| just now | ngayon lang | karon lang |
| 1 minute ago | 1 minuto ang nakalipas | 1 ka minuto na ang milabay |
| 8 minutes ago | 8 minuto ang nakalipas | 8 ka minuto na ang milabay |
| 1 hour ago | 1 oras ang nakalipas | 1 ka oras na ang milabay |
| 2 hours ago | 2 oras ang nakalipas | 2 ka oras na ang milabay |

## Your location (`src/js/location.js`)

**Not on the site anymore (27 Dec 2026).** No need to check this section.

| English | Filipino | Bisaya |
|---|---|---|
| Use my location | Gamitin ang lokasyon ko | Gamita ang akong lokasyon |
| Now choose a service to see the best match. | Pumili ngayon ng serbisyo para makita ang pinakaangkop na lugar. | Pagpili karon og serbisyo aron makita ang labing angay nga lugar. |
| Finding your location... | Hinahanap ang iyong lokasyon... | Gipangita ang imong lokasyon... |
| Location is turned off for this site. | Hindi pinayagan ang lokasyon para sa site na ito. | Wala gitugotan ang lokasyon para ani nga site. |
| We could not find your location. Try again. | Hindi namin mahanap ang iyong lokasyon. Subukan ulit. | Wala namo makit-i ang imong lokasyon. Sulayi pag-usab. |
| Distances are from your location. | Ang layo ay mula sa iyong lokasyon. | Ang gilay-on gikan sa imong lokasyon. |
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
| About (number) km. Google Maps shows the travel time. | Mga (number) km. Makikita sa Google Maps ang oras ng biyahe. | Mga (number) km. Makita sa Google Maps ang oras sa biyahe. |
| Share your location to see the way there. | Ibahagi ang iyong lokasyon para makita ang daan. | Ipaambit ang imong lokasyon aron makita ang dalan. |
| Use my location | Gamitin ang lokasyon ko | Gamita ang akong lokasyon |
| My location | Lokasyon ko | Akong lokasyon |
| Finding your location... | Hinahanap ang iyong lokasyon... | Gipangita ang imong lokasyon... |
| Location is turned off for this site. You can still start in Google Maps. | Hindi pinayagan ang lokasyon para sa site na ito. Pwede ka pa ring magsimula sa Google Maps. | Wala gitugotan ang lokasyon para ani nga site. Pwede gihapon nimo sugdan sa Google Maps. |
| We could not find your location. Try again, or start in Google Maps. | Hindi namin mahanap ang iyong lokasyon. Subukan ulit, o magsimula sa Google Maps. | Wala namo makit-i ang imong lokasyon. Sulayi pag-usab, o sugdi sa Google Maps. |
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
| If you share your location, it is used only to sort nearby places and show how far they are. OroCare does not save it. Opening a map sends it to Google Maps. | Kung ibabahagi mo ang iyong lokasyon, gagamitin lang ito para ayusin ang mga kalapit na lugar at ipakita kung gaano kalayo ang mga ito. Hindi ito sine-save ng OroCare. Kapag nagbukas ka ng mapa, ipapadala ito sa Google Maps. | Kung imong ipaambit ang imong lokasyon, gamiton lang kini sa paghan-ay sa duol nga mga lugar ug sa pagpakita kung unsa kini kalayo. Dili kini i-save sa OroCare. Kung moabli ka og mapa, ipadala kini sa Google Maps. |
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
| Compare places | Paghambingin ang mga lugar | Itandi ang mga lugar |
| Add to compare | Isama sa paghahambing | Iapil sa pagtandi |
| Tick 2 places to compare | Pumili ng 2 lugar na ikukumpara | Pagpili og 2 ka lugar nga itandi |
| Cancel | Kanselahin | Kanselahon |
| 9 places | 9 lugar | 9 ka lugar |
| Show all 9 places | Ipakita lahat ng 9 lugar | Ipakita ang tanang 9 ka lugar |
| In an emergency, call 911. OroCare does not save your location. | Kung emergency, tumawag sa 911. Hindi sine-save ng OroCare ang iyong lokasyon. | Kung emergency, tawag sa 911. Dili i-save sa OroCare ang imong lokasyon. |
| All services today | Lahat ng serbisyo ngayong araw | Tanang serbisyo karong adlawa |
| Contact and location | Contact at lokasyon | Kontak ug lokasyon |
| Oldest update: | Pinakalumang update: | Pinakakaraan nga update: |
| Enter your minutes to each place, with waiting and walking. | Ilagay ang iyong minuto papunta sa bawat lugar, kasama ang paghihintay at paglalakad. | Ibutang ang imong minuto padulong sa matag lugar, apil ang paghulat ug paglakaw. |
| Sample data. Nothing is reserved. Not for care decisions. | Halimbawa lang ito. Walang nakareserba. Hindi para sa mga desisyon sa pagpapagamot. | Pananglitan lang kini. Walay gireserba. Dili para sa mga desisyon sa pagpatambal. |
| Travel minutes | Minuto ng biyahe | Minuto sa biyahe |
| You arrive | Iyong pagdating | Imong pag-abot |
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
| Choose a service above to see where you can go. | Pumili ng serbisyo sa itaas para makita kung saan ka pwedeng pumunta. | Pilia ang serbisyo sa taas aron makita kung asa ka pwede moadto. |
| Go here now | Dito pumunta ngayon | Adto dinhi karon |
| No good match right now. See the places below, and call before you go. | Walang magandang tugma ngayon. Tingnan ang mga lugar sa ibaba, at tumawag muna bago umalis. | Walay haom kaayo karon. Tan-awa ang mga lugar sa ubos, ug tawag una sa dili pa molakaw. |
| From | Mula sa | Gikan sa |
| Share your location to see distance and when to leave. | Ibahagi ang iyong lokasyon para makita ang layo at kung kailan aalis. | Ipaambit ang imong lokasyon aron makita ang gilay-on ug kanus-a molakaw. |
| Can go now | Pwede nang puntahan ngayon | Pwede nang adtoan karon |
| Call first | Tumawag muna | Tawag una |
| Walk-ins ended or not available | Tapos na ang walk-in o walang serbisyo | Nahuman na ang walk-in o walay serbisyo |

## Old Plan my visit (26 Dec 2026)

**Not on the site anymore (27 Dec 2026).** No need to check this section. The new wording is under "Plan My Visit" below.

Code file: `src/js/plan-text.js`. `{1}` is a time or a number. In "Leave ... at ...", `{1}` is the time and `{2}` is a facility.

**Needs a nurse too:** the question about laboratory results before medicine, and the lines about a doctor's request or prescription.

| English | Filipino | Bisaya |
|---|---|---|
| Plan my visit | Iplano ang aking pagbisita | Iplano ang akong bisita |
| Need more than one stop? See where to go first. | Marami ka bang pupuntahan? Tingnan kung saan ka muna pupunta. | Daghan kag adtoan? Tan-awa kung asa una moadto. |
| Back | Bumalik | Balik |
| Back to the main page | Bumalik sa main page | Balik sa main page |
| Continue | Magpatuloy | Padayon |
| Make my plan | Gawin ang aking plano | Himoa ang akong plano |
| {service} at {facility}: cancelled today. | {service} sa {facility}: kanselado ngayong araw. | {service} sa {facility}: kanselado karong adlawa. |
| {service} at {facility}: no longer confirmed. Call first. | {service} sa {facility}: hindi na kumpirmado. Tumawag muna. | {service} sa {facility}: dili na kumpirmado. Tawag una. |
| {service} at {facility}: now confirmed. | {service} sa {facility}: kumpirmado na. | {service} sa {facility}: kumpirmado na. |
| {service} at {facility}: the cutoff is now {time}. | {service} sa {facility}: ang cutoff ngayon ay {time}. | {service} sa {facility}: ang cutoff karon kay {time}. |
| {service}: go to {facility} instead. | {service}: sa {facility} na lang pumunta. | {service}: adto na lang sa {facility}. |
| {service}: fits today, at {facility}. | {service}: kasya na ngayong araw, sa {facility}. | {service}: maabot na karong adlawa, sa {facility}. |
| {service}: moved to another day. | {service}: inilipat sa ibang araw. | {service}: gibalhin sa laing adlaw. |
| The order of your stops is different. | Nagbago ang ayos ng iyong mga pupuntahan. | Nausab ang han-ay sa imong mga adtoan. |
| Update my plan | I-update ang aking plano | I-update ang akong plano |
| Start over | Magsimula ulit | Sugod pag-usab |
| Step {1} of 3 | Hakbang {1} ng 3 | Lakang {1} sa 3 |
| What do you need? | Ano ang kailangan mo? | Unsa imong kinahanglan? |
| Choose everything you need for this trip. | Piliin ang lahat ng kailangan mo sa lakad na ito. | Pilia ang tanan nimong kinahanglan karong lakawa. |
| Choose at least one. | Pumili ng kahit isa. | Pagpili og bisan usa. |
| A few questions | Ilang tanong | Pipila ka pangutana |
| Your plan | Ang iyong plano | Imong plano |
| In an emergency, call 911. Do not wait for a plan. | Kung emergency, tumawag sa 911. Huwag nang maghintay ng plano. | Kung emergency, tawag sa 911. Ayaw paghulat og plano. |
| OroCare does not save your answers. They go away when you close or reload this page. | Hindi sine-save ng OroCare ang iyong mga sagot. Mawawala ang mga ito kapag isinara o ni-reload mo ang page. | Dili i-save sa OroCare ang imong mga tubag. Mawala kini kung imong isira o i-reload ang page. |
| Yes | Oo | Oo |
| No | Wala / Hindi | Wala / Dili |
| Choose the travel time | Piliin ang oras ng biyahe | Pilia ang oras sa biyahe |
| Choose your clinic | Piliin ang iyong klinika | Pilia ang imong klinika |
| Not in this list, or not sure | Wala sa listahan, o hindi sigurado | Wala sa lista, o dili sigurado |
| {1} minutes | {1} minuto | {1} minutos |
| How long is your trip to the first stop? | Gaano katagal ang biyahe mo papunta sa unang pupuntahan? | Unsa kadugay ang imong biyahe padulong sa unang adtoan? |
| What time can you leave? | Anong oras ka makakaalis? | Unsang orasa ka makalakaw? |
| How long should we set aside for each stop? | Ilang minuto ang ilalaan natin sa bawat pupuntahan? | Pila ka minuto ang atong igahin sa matag adtoan? |
| Do you already have a laboratory request? | Mayroon ka na bang request para sa laboratory? | Naa na ba kay request para sa laboratory? |
| Do you already have a prescription? | Mayroon ka na bang reseta? | Naa na ba kay reseta? |
| Does your doctor need the laboratory results before giving medicine? | Kailangan ba ng iyong doktor ang resulta ng laboratory bago magbigay ng gamot? | Kinahanglan ba sa imong doktor ang resulta sa laboratory usa mohatag og tambal? |
| Are you using the PhilHealth free check-up benefit (YAKAP)? | Gagamitin mo ba ang libreng check-up ng PhilHealth (YAKAP)? | Gamiton ba nimo ang libreng check-up sa PhilHealth (YAKAP)? |
| Which is your registered clinic? | Saang klinika ka nakarehistro? | Asa nga klinika ka naka-rehistro? |
| Please answer this question. | Pakisagot ang tanong na ito. | Palihug tubaga kini nga pangutana. |
| This time has passed. Choose a later time. | Lumipas na ang oras na ito. Pumili ng mas huling oras. | Milabay na kini nga oras. Pagpili og mas ulahi nga oras. |
| We cannot make a plan without the live status. Try again in a moment, or call the facility. | Hindi kami makakagawa ng plano kung walang live status. Subukan ulit mamaya, o tumawag sa pasilidad. | Dili kami makahimo og plano kung walay live status. Sulayi pag-usab unya, o tawag sa pasilidad. |
| Ready to go | Pwede nang umalis | Pwede na molakaw |
| Every stop fits today and is confirmed. | Kasya ang lahat ngayong araw at kumpirmado na. | Maabot ang tanan karong adlawa ug kumpirmado na. |
| Call first | Tumawag muna | Tawag una |
| Every stop fits today, but at least one is not confirmed. | Kasya ang lahat ngayong araw, pero may hindi pa kumpirmado. | Maabot ang tanan karong adlawa, apan naay wala pa makumpirma. |
| Only some stops fit today | Ilan lang ang kasya ngayong araw | Pipila ra ang maabot karong adlawa |
| See "Another day" below. | Tingnan ang "Ibang araw" sa ibaba. | Tan-awa ang "Laing adlaw" sa ubos. |
| Do not go yet | Huwag munang umalis | Ayaw una lakaw |
| No stop fits today. | Walang kasya ngayong araw. | Walay maabot karong adlawa. |
| All done | Tapos na ang lahat | Humana ang tanan |
| You finished every stop. | Natapos mo na ang lahat ng pupuntahan. | Nahuman na nimo ang tanan nga adtoan. |
| No more stops today | Wala nang pupuntahan ngayong araw | Wala nay adtoan karong adlawa |
| See "Another day" below. | Tingnan ang "Ibang araw" sa ibaba. | Tan-awa ang "Laing adlaw" sa ubos. |
| Sample data. The opening hours, cutoffs and statuses are made up. | Sample na datos. Gawa-gawa lang ang oras ng pagbubukas, cutoff at status. | Sampol nga datos. Himo-himo lang ang oras sa pag-abli, cutoff ug status. |
| Leave {2} at {1} | Umalis sa {2} nang {1} | Lakaw gikan sa {2} sa {1} |
| Leave at {1} | Umalis nang {1} | Lakaw sa {1} |
| Finish around {1} | Matatapos bandang {1} | Mahuman mga {1} |
| Arrive around {1} | Darating bandang {1} | Moabot mga {1} |
| Arrive before {1} | Dumating bago mag-{1} | Abot sa dili pa {1} |
| Opens at {1} | Magbubukas nang {1} | Moabli sa {1} |
| Times are a guide. OroCare cannot promise that you will be served. | Gabay lang ang mga oras. Hindi maipapangako ng OroCare na maaasikaso ka. | Giya lang ang mga oras. Dili makasaad ang OroCare nga maatiman ka. |
| Your plan changed | Nagbago ang iyong plano | Nausab ang imong plano |
| Changed | Nagbago | Nausab |
| not known | hindi alam | wala mahibaloi |
| Done | Tapos na | Humana |
| Not done yet | Hindi pa tapos | Wala pa mahuman |
| Done at {1} | Natapos nang {1} | Nahuman sa {1} |
| Cost | Bayad | Bayad |
| Not known. Call to ask. | Hindi alam. Tumawag para magtanong. | Wala mahibaloi. Tawag aron mangutana. |
| Call | Tawagan | Tawag |
| No confirmed number | Walang kumpirmadong numero | Walay kumpirmadong numero |
| Ask for your laboratory request at the check-up. | Hingin ang iyong request para sa laboratory sa check-up. | Pangayo sa imong request para sa laboratory sa check-up. |
| Ask for your prescription at the check-up. | Hingin ang iyong reseta sa check-up. | Pangayo sa imong reseta sa check-up. |
| You may need a doctor's request. Call the facility to ask. | Baka kailangan mo ng request ng doktor. Tumawag sa pasilidad para magtanong. | Basin kinahanglan nimo og request sa doktor. Tawag sa pasilidad aron mangutana. |
| You may need a doctor's prescription. Call the facility to ask. | Baka kailangan mo ng reseta ng doktor. Tumawag sa pasilidad para magtanong. | Basin kinahanglan nimo og reseta sa doktor. Tawag sa pasilidad aron mangutana. |
| Ask your clinic which laboratory is covered. | Itanong sa iyong klinika kung aling laboratory ang sakop. | Pangutan-a ang imong klinika kung asa nga laboratory ang sakop. |
| Another day | Ibang araw | Laing adlaw |
| Your doctor needs the laboratory results first. | Kailangan muna ng iyong doktor ang resulta ng laboratory. | Kinahanglan una sa imong doktor ang resulta sa laboratory. |
| The check-up has to come first, and it does not fit today. | Kailangang mauna ang check-up, at hindi ito kasya ngayong araw. | Kinahanglan una ang check-up, ug dili kini maabot karong adlawa. |
| Not available today. | Walang serbisyo ngayong araw. | Walay serbisyo karong adlawa. |
| No facility in OroCare lists this service. | Walang pasilidad sa OroCare na naglista ng serbisyong ito. | Walay pasilidad sa OroCare nga naglista niini nga serbisyo. |
| We do not know your registered clinic. Call PhilHealth or your clinic to ask. | Hindi namin alam ang iyong rehistradong klinika. Tumawag sa PhilHealth o sa iyong klinika. | Wala mi kahibalo sa imong rehistradong klinika. Tawag sa PhilHealth o sa imong klinika. |
| We do not know which places give free medicine with this benefit. Call to ask. | Hindi namin alam kung saan nagbibigay ng libreng gamot sa benepisyong ito. Tumawag para magtanong. | Wala mi kahibalo kung asa naghatag og libreng tambal ani nga benepisyo. Tawag aron mangutana. |
| The hours are not known. Call to ask. | Hindi alam ang oras. Tumawag para magtanong. | Wala mahibaloi ang oras. Tawag aron mangutana. |
| You would arrive after the cutoff. | Darating ka pagkatapos ng cutoff. | Moabot ka human sa cutoff. |
| The travel time is not known. | Hindi alam ang oras ng biyahe. | Wala mahibaloi ang oras sa biyahe. |

## In a Rush (new, 27 Dec 2026)

Code file: `src/js/rush-panel.js`. `{service}` is a service. Numbers are examples.

**Needs a nurse too:** the emergency question and its button.

| English | Filipino | Bisaya |
|---|---|---|
| In a Rush | Nagmamadali | Nagdali |
| Close | Isara | Isira |
| See the nearest places that are Not Busy right now. | Tingnan ang mga pinakamalapit na lugar na hindi busy ngayon. | Tan-awa ang pinakaduol nga mga lugar nga dili busy karon. |
| Is this an emergency? Do not wait. | Emergency ba ito? Huwag nang maghintay. | Emergency ba kini? Ayaw paghulat. |
| Emergency Help | Tulong sa emergency | Tabang sa emergency |
| Share your location | Ibahagi ang iyong lokasyon | Ipaambit ang imong lokasyon |
| Use my location | Gamitin ang lokasyon ko | Gamita ang akong lokasyon |
| Finding your location... | Hinahanap ang iyong lokasyon... | Gipangita ang imong lokasyon... |
| We have your location. | Nakuha na namin ang iyong lokasyon. | Naa na namo ang imong lokasyon. |
| Update | I-update | I-update |
| We need it to find the nearest place. OroCare does not save it. | Kailangan ito para mahanap ang pinakamalapit na lugar. Hindi ito sine-save ng OroCare. | Kinahanglan kini aron makit-an ang pinakaduol nga lugar. Dili kini i-save sa OroCare. |
| Location is turned off for this site. Turn it on in your browser settings, then try again. | Hindi pinayagan ang lokasyon para sa site na ito. I-on ito sa settings ng iyong browser, saka subukan ulit. | Wala gitugotan ang lokasyon para ani nga site. I-on kini sa settings sa imong browser, unya sulayi pag-usab. |
| We could not find your location. Try again. | Hindi namin mahanap ang iyong lokasyon. Subukan ulit. | Wala namo makit-i ang imong lokasyon. Sulayi pag-usab. |
| What do you need? | Ano ang kailangan mo? | Unsa ang imong kinahanglan? |
| Choose one or more. | Pumili ng isa o higit pa. | Pagpili og usa o daghan pa. |
| Share your location first, then the places show here. | Ibahagi muna ang iyong lokasyon, saka lalabas dito ang mga lugar. | Ipaambit una ang imong lokasyon, unya mogawas dinhi ang mga lugar. |
| 1 Not Busy place, nearest first | 1 lugar na hindi busy, una ang pinakamalapit | 1 ka lugar nga dili busy, una ang pinakaduol |
| 3 Not Busy places, nearest first | 3 lugar na hindi busy, una ang pinakamalapit | 3 ka lugar nga dili busy, una ang pinakaduol |
| No place is Not Busy for {service} right now. | Walang lugar na hindi busy para sa {service} ngayon. | Walay lugar nga dili busy para sa {service} karon. |
| No place can do any of these services today. | Walang lugar na makakagawa ng mga serbisyong ito ngayon. | Walay lugar nga makahimo ani nga mga serbisyo karon. |
| See all places | Tingnan ang lahat ng lugar | Tan-awa ang tanang lugar |
| 1 place, nearest first | 1 lugar, una ang pinakamalapit | 1 ka lugar, una ang pinakaduol |
| 3 places, nearest first | 3 lugar, una ang pinakamalapit | 3 ka lugar, una ang pinakaduol |
| No place is Not Busy for all of these right now. You can choose fewer services, or pick from these places. They offer all of them, and one is Not Busy. | Walang lugar na hindi busy para sa lahat ng ito ngayon. Pwede kang pumili ng mas kaunting serbisyo, o pumili sa mga lugar na ito. Mayroon sila ng lahat, at isa ang hindi busy. | Walay lugar nga dili busy para sa tanan ani karon. Pwede ka mopili og mas gamay nga serbisyo, o mopili ani nga mga lugar. Naa nila ang tanan, ug usa ang dili busy. |
| No place is Not Busy for all of these right now. You can choose fewer services, or pick from these places. They offer all of them, and most are Not Busy. | Walang lugar na hindi busy para sa lahat ng ito ngayon. Pwede kang pumili ng mas kaunting serbisyo, o pumili sa mga lugar na ito. Mayroon sila ng lahat, at karamihan ay hindi busy. | Walay lugar nga dili busy para sa tanan ani karon. Pwede ka mopili og mas gamay nga serbisyo, o mopili ani nga mga lugar. Naa nila ang tanan, ug kadaghanan dili busy. |
| The places that offer all of these are busy or not confirmed right now. You can choose fewer services, or pick from these places. | Busy o hindi pa kumpirmado ngayon ang mga lugar na may lahat ng ito. Pwede kang pumili ng mas kaunting serbisyo, o pumili sa mga lugar na ito. | Busy o wala pa makumpirma karon ang mga lugar nga naay tanan ani. Pwede ka mopili og mas gamay nga serbisyo, o mopili ani nga mga lugar. |
| No place can do all of these today. You can choose fewer services, or pick from these places. They can do the most of them. | Walang lugar na makakagawa ng lahat ng ito ngayon. Pwede kang pumili ng mas kaunting serbisyo, o pumili sa mga lugar na ito. Sila ang makakagawa ng pinakamarami. | Walay lugar nga makahimo sa tanan ani karon. Pwede ka mopili og mas gamay nga serbisyo, o mopili ani nga mga lugar. Sila ang makahimo sa pinakadaghan. |
| Not offered here: | Wala rito: | Wala diri: |
| Not possible today: | Hindi pwede ngayon: | Dili mahimo karon: |
| Call | Tawagan | Tawag |

## Plan My Visit (new, 27 Dec 2026)

Code file: `src/js/plan-text.js`. `{service}` is a service and `{time}` is a clock time.

**Needs a nurse too:** the lines about a doctor's request or a prescription.

| English | Filipino | Bisaya |
|---|---|---|
| Plan My Visit | Iplano ang aking pagbisita | Iplano ang akong bisita |
| Back to the main page | Bumalik sa main page | Balik sa main page |
| Back to the list | Bumalik sa listahan | Balik sa lista |
| For several errands in one place. Choose where you are going and what you need there. | Para sa maraming lakad sa iisang lugar. Piliin kung saan ka pupunta at ano ang kailangan mo doon. | Para sa daghang lakaw sa usa ka lugar. Pilia kung asa ka moadto ug unsa ang imong kinahanglan didto. |
| Where are you going? | Saan ka pupunta? | Asa ka moadto? |
| Change | Baguhin | Usba |
| What do you need there? | Ano ang kailangan mo doon? | Unsa ang imong kinahanglan didto? |
| Not offered here | Wala rito | Wala diri |
| Choose at least one service to see your visit. | Pumili ng kahit isang serbisyo para makita ang iyong pagbisita. | Pagpili og bisan usa ka serbisyo aron makita ang imong bisita. |
| Your visit | Ang iyong pagbisita | Ang imong bisita |
| Earliest cutoff first. You choose the order. | Una ang pinakamaagang cutoff. Ikaw ang pipili ng pagkakasunod-sunod. | Una ang pinakasayo nga cutoff. Ikaw ang mopili sa han-ay. |
| Good to know | Dapat malaman | Angay mahibaloan |
| What to bring | Mga dadalhin | Unsay dad-on |
| Requirements differ. Call the facility to confirm. | Iba-iba ang kailangan. Tumawag muna sa pasilidad. | Lahi-lahi ang kinahanglan. Tawag usa sa pasilidad. |
| Call | Tawagan | Tawag |
| OroCare does not book your visit or save a place in line. | Hindi nagbu-book ang OroCare ng iyong pagbisita at hindi ito nagrereserba ng lugar sa pila. | Ang OroCare dili mo-book sa imong bisita ug dili moreserba og lugar sa linya. |
| {service} is not offered here. You will need another facility for it. | Walang {service} rito. Kailangan mo ng ibang pasilidad para dito. | Walay {service} diri. Kinahanglan nimo og laing pasilidad para niini. |
| There is no doctor here today. | Walang doktor dito ngayon. | Walay doktor dinhi karon. |
| {service} is not available today. You may need to go another day. | Walang {service} ngayon. Maaaring kailangan mong pumunta sa ibang araw. | Walay {service} karon. Basin kinahanglan kang mobalik sa laing adlaw. |
| {service}: walk-ins ended at {time}. You may need to go another day. | {service}: tapos na ang walk-in noong {time}. Maaaring kailangan mong pumunta sa ibang araw. | {service}: nahuman na ang walk-in sa {time}. Basin kinahanglan kang mobalik sa laing adlaw. |
| {service} is not confirmed today. Call first. | Hindi pa kumpirmado ang {service} ngayon. Tumawag muna. | Wala pa makumpirma ang {service} karon. Tawag una. |
| {service} closes first, at {time}. | Unang magsasara ang {service}, sa {time}. | Ang {service} ang unang mosira, sa {time}. |
| Lab tests usually need a doctor's request. If you do not have one yet, ask at the consultation first. | Karaniwang kailangan ng request ng doktor ang lab test. Kung wala ka pa nito, humingi muna sa konsultasyon. | Kasagaran kinahanglan og request sa doktor ang lab test. Kung wala pa kay ingon ani, pangayo una sa konsulta. |
| Lab tests usually need a doctor's request. Bring it with you. | Karaniwang kailangan ng request ng doktor ang lab test. Dalhin ito. | Kasagaran kinahanglan og request sa doktor ang lab test. Dad-a kini. |
| A refill usually needs a prescription. If you do not have one yet, ask at the consultation first. | Karaniwang kailangan ng reseta ang refill. Kung wala ka pa nito, humingi muna sa konsultasyon. | Kasagaran kinahanglan og reseta ang refill. Kung wala pa kay reseta, pangayo una sa konsulta. |
| A refill usually needs a prescription. Bring it with you. | Karaniwang kailangan ng reseta ang refill. Dalhin ito. | Kasagaran kinahanglan og reseta ang refill. Dad-a kini. |

## Added 27 Dec 2026: main page, details window and short times

Code files: `src/js/patientView.js`, `src/js/finder-text.js`, `src/js/facility-details.js` and `src/js/time-ago.js`. These replace older wording above for the same places on the site.

| English | Filipino | Bisaya |
|---|---|---|
| All services | Lahat ng serbisyo | Tanang serbisyo |
| Last Updated: | Huling update: | Katapusang update: |
| Hospital or symptom | Ospital o sintomas | Ospital o gibati |
| All Facilities | Lahat ng Pasilidad | Tanang Pasilidad |
| Least busy first. | Una ang hindi gaanong busy. | Una ang dili kaayo busy. |
| Booking | Pag-book | Pag-book |
| 23m ago | 23m ang nakalipas | 23m na ang milabay |
| 2h ago | 2h ang nakalipas | 2h na ang milabay |
| 1 minute left. | 1 minuto na lang. | 1 ka minuto na lang. |
| 25 minutes left. | 25 minuto na lang. | 25 ka minuto na lang. |
| Check the travel time in Directions. | Tingnan ang oras ng biyahe sa Direksyon. | Tan-awa ang oras sa biyahe sa Direksyon. |

## Added 28 Dec 2026: "My hospital"

Code files: `src/js/plan-text.js` (from `trusted` to `trustHow`), `src/js/privacy-notice.js` (the point about the saved hospital) and `phoneSubtitle` in `src/js/patientView.js`. Every Filipino and Bisaya line there is a draft. The main ones:

| English | Filipino | Bisaya |
|---|---|---|
| Save your usual hospital or health center. | I-save ang ospital o health center na madalas mong puntahan. | I-save ang ospital o health center nga kanunay nimong adtoan. |
| Which place do you usually go to? | Saan ka madalas pumunta? | Asa ka kanunay moadto? |
| My hospital | Aking ospital | Akong ospital |
| My health center | Aking health center | Akong health center |
| Save as my hospital | I-save bilang aking ospital | I-save isip akong ospital |
| Change my hospital | Palitan ang aking ospital | Usba ang akong ospital |
| Saved. It is at the top of the main page. | Na-save na. Makikita ito sa itaas ng main page. | Na-save na. Makita kini sa ibabaw sa main page. |
| It replaces J.R. Borja General Hospital. | Papalitan nito ang J.R. Borja General Hospital. | Ilisan niini ang J.R. Borja General Hospital. |
| No doctor today | Walang doktor ngayon | Walay doktor karon |

## Services not confirmed or not available (new, 28 Dec 2026)

Code files: `src/js/facility-details.js` and `src/js/patientView.js`

| English | Filipino | Bisaya |
|---|---|---|
| Not Confirmed Yet | Hindi Pa Kumpirmado | Wala Pa Makumpirma |
| These may change anytime today. Call before you go. | Maaari itong magbago anumang oras ngayon. Tumawag muna bago pumunta. | Mahimong mausab kini bisan unsang orasa karon. Tawag una sa dili pa ka molakaw. |
| Not Available | Hindi Available | Dili Available |
| Reason | Dahilan | Hinungdan |
| No reason given. Call the facility to ask. | Walang ibinigay na dahilan. Tumawag sa pasilidad para magtanong. | Walay gihatag nga hinungdan. Tawag sa pasilidad aron mangutana. |
| No services confirmed yet today. | Wala pang nakumpirmang serbisyo ngayon. | Wala pay nakumpirma nga serbisyo karon. |
| No more services today. | Wala nang serbisyo ngayong araw. | Wala nay serbisyo karong adlawa. |
| Closed | Sarado Na | Sirado Na |
| Available earlier today. Walk-ins ended at {time}. | Available ito kanina. Natapos ang walk-in nang {time}. | Available kini ganina. Natapos ang walk-in sa {time}. |
| Walk-ins ended at {time}. | Natapos ang walk-in nang {time}. | Natapos ang walk-in sa {time}. |
| Services, Doctors, Visit Info (tabs) | Serbisyo, Doktor, Pagbisita | Serbisyo, Doktor, Pagbisita |
| Location | Lokasyon | Lokasyon |
| Available Services | Mga Available na Serbisyo | Available nga Serbisyo |
| No services available right now. | Walang available na serbisyo ngayon. | Walay available nga serbisyo karon. |
| Walk in before | Pumunta bago ang | Adto sa wala pa ang |
| 2 of 3 available | 2 sa 3 ang available | 2 sa 3 ang available |
| On a Break | Nakapahinga | Nagpahulay |
| Not In | Wala Rito | Wala Diri |
| Sample names, not real doctors. | Mga sample na pangalan, hindi totoong doktor. | Sampol nga mga ngalan, dili tinuod nga doktor. |
| A doctor is in today. | May doktor ngayon. | Naay doktor karon. |
| The facility has not confirmed its doctors today. Call to ask. | Hindi pa kinukumpirma ng pasilidad ang mga doktor ngayon. Tumawag para magtanong. | Wala pa makumpirma sa pasilidad ang mga doktor karon. Tawag aron mangutana. |

The headings on the patient page now use capital letters. Older tables above may still show them in lowercase.

## Choosing several services (new, 28 Dec 2026)

Code file: `src/js/finder-text.js`. "Not available" on the cards is in `src/js/patientView.js`.

| English | Filipino | Bisaya |
|---|---|---|
| Services | Mga Serbisyo | Mga Serbisyo |
| No doctors are listed for this service. | Walang doktor na nakalista para sa serbisyong ito. | Walay doktor nga nalista alang niini nga serbisyo. |
| Clear | Alisin | Tangtanga |
| 3 Services | 3 Serbisyo | 3 ka Serbisyo |
| All 3 Services Available | Available ang Lahat ng 3 Serbisyo | Available ang Tanang 3 ka Serbisyo |
| Only Some Available | Ilan Lang ang Available | Pipila Ra ang Available |
| 3 services available now | 3 serbisyo ang available ngayon | 3 ka serbisyo ang available karon |
| No place has this available right now. | Walang lugar na available ito ngayon. | Walay lugar nga available kini karon. |
| Not available | Hindi available | Dili available |

## Plan My Visit offer, and places not confirmed yet (new, 28 Dec 2026)

Code files: `src/js/finder-text.js` and `src/js/plan-text.js`. The last row is in `src/js/patientView.js`.

| English | Filipino | Bisaya |
|---|---|---|
| Need All 3 in One Visit? | Kailangan ang 3 sa Isang Pagbisita? | Kinahanglan ang 3 sa Usa ka Bisita? |
| Choose a hospital and see what closes first and what to bring. | Pumili ng ospital at tingnan kung ano ang unang magsasara at ano ang dadalhin. | Pagpili og ospital ug tan-awa kung unsay unang mosira ug unsay dad-on. |
| 2 of 3 available now, 1 not confirmed | 2 sa 3 ang available ngayon, 1 ang hindi pa kumpirmado | 2 sa 3 ang available karon, 1 ang wala pa makumpirma |
| Your saved hospital does not have everything you picked today. | Wala sa na-save mong ospital ang lahat ng pinili mo ngayon. | Wala sa imong na-save nga ospital ang tanan nimong gipili karon. |
| This place does not have everything you picked today. | Wala sa lugar na ito ang lahat ng pinili mo ngayon. | Wala niining lugara ang tanan nimong gipili karon. |
| Choose Another Place | Pumili ng Ibang Lugar | Pagpili og Laing Lugar |
| 5 places available now. 1 place not confirmed yet. | 5 lugar ang available ngayon. 1 lugar ang hindi pa kumpirmado. | 5 ka lugar ang available karon. 1 ka lugar ang wala pa makumpirma. |
| Not Confirmed Yet, Call First | Hindi Pa Kumpirmado, Tumawag Muna | Wala Pa Makumpirma, Tawag Una |
| No Services Confirmed Right Now | Walang Kumpirmadong Serbisyo Ngayon | Walay Kumpirmado nga Serbisyo Karon |
| Call before you go: | Tumawag muna bago pumunta: | Tawag una sa dili pa molakaw: |
| Emergency? Call 911 or go to an ER | Emergency? Tumawag sa 911 o pumunta sa ER | Emergency? Tawag sa 911 o adto sa ER |
| 3 available (on the map) | 3 ang available | 3 ang available |
| See which services are open and how busy they are. | Tingnan kung aling mga serbisyo ang bukas at gaano ka-busy. | Tan-awa kung unsang mga serbisyo ang bukas ug unsa ka busy. |

## Saving and unsaving a hospital (new, 28 Dec 2026)

Code file: `src/js/plan-text.js`.

| English | Filipino | Bisaya |
|---|---|---|
| Tap a place to save it. Tap it again to unsave it. | I-tap ang lugar para i-save. I-tap ulit para alisin. | I-tap ang lugar aron i-save. I-tap pag-usab aron dili na ma-save. |
| Not saved anymore. | Hindi na ito naka-save. | Wala na kini ma-save. |
| Unsave (read by screen readers) | Alisin sa naka-save | Ayaw na i-save |
