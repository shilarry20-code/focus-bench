'use strict';
/* The story's cities, written short. TS_TEXT[country] holds them in travel order, and tsRead turns them into levels.
     = city | how hard (0-1) | wind: every, strength | lean | soft | scene | ground
     @ key Name | skin | hair | clothes | hairstyle                    a customer (they can turn up again in later cities)
     kind | the job's name | who: what they say // who: more | the floors
   kinds: tall, order, calm, fixed, rescue, race, side (always the 7th, and it can be skipped), mark (always the 8th).
   the floors: in an order "+A" (has it), "A > B" (A somewhere above B), "A ^ B" (A right on top of B), "A !" (on the very top),
   split by ;. In fixed and rescue a list, and a rescue starts with L or R, the way it's leaning. In a race it's who's building,
   and their name if they aren't the one talking. A landmark can end with => who: what they say afterwards.
   Heights, goals and how hard it gets come from the city's number, so they climb evenly along the way. */
const TS_TEXT = {us: `
= philadelphia | .3 | 3,1.1 | 0 | 0 | rows | green
@ sal Sal|#e6b48c|#3a2c26|#3f7a5a|cap
@ denise Denise|#8f5a3c|#2a2020|#c8453a|bun
tall|Hold the onions|sal: I've sold sandwiches on this corner for twenty-two years, and now I want to live above it. Thirty-four stories, and don't block my sign.
order|The lunch line|sal: My customers stand outside for an hour. Give them an arcade to wait in, and put the diner right on top of it so they can smell it.|Diner ^ Arcade
calm|The good china|denise: I run the history tours, and we're moving a tea set that's older than the country. I've got it on my lap. Please, please go slowly.
fixed|Parade leftovers|denise: These were floats in the parade last week. The city says they've got to be off the street by tonight, so they all have to go in.|Flower shop,Dance studio,Jazz club,Popcorn factory,Hot dog stand,Roller coaster
rescue|My cousin's shortcut|sal: My cousin said he didn't need plans. He had a feeling. This is what the feeling looks like.|R Noodle bar,Basketball court,Cinema
race|North side, south side|sal: The guy across the street says his sandwiches are better, and now he says his building's going to be better too. I can't let both of those stand.|sal:the guy across the street
side|The top of the steps|denise: There's a lot at the top of a very long flight of steps. Everybody runs up it once and then goes home. The wind up there is something else.
mark|Old City Tower|denise: They want a tower where the market used to be. Clock works inside, so the tour groups stop asking me what time it is, and the newsroom somewhere above that.|Newsroom > Clock works => denise: It looks like it's always been there. That's the nicest thing I know how to say about a building.

= washingtondc | .31 | 4,1.2 | 0 | 0 | capital | green
@ okafor Mr. Okafor|#5f3a26|#bdb6b0|#2f4a73|short
@ grace Grace|#f0c6a2|#8a4b2a|#8a5fa8|long
tall|Eleven signatures|grace: I'm the intern, so I got the building permit signed. It took eleven people and nine weeks. You can start now. Right now, before anybody changes their mind.
order|Rocks from space|okafor: My museum was given a very large meteorite, and nobody asked how much it weighs. I need a proper floor for it, and a dentist somewhere above it. The dentist was here first.|Dentist > Meteorite museum
calm|The long vote|grace: There's a vote going on next door and it's been nine hours. If the lights so much as flicker, they have to start over.
race|The other committee|grace: There were two committees, so now there are two buildings. Ours has to be done first or my boss is going to be impossible.|grace:the other committee
fixed|Lost and found|okafor: These have been in our basement since before I worked here. The form says "return to owner" and the owner is now you.|Wizard's study,Newsroom,Grandma's parlor,Meteorite museum,Tailor,Clock works
rescue|Budget cuts|okafor: They ran out of money after three floors and called it finished. I'd call it a lot of things, but not that.|L Newsroom,Print shop,Clock works
side|No ladders after dark|okafor: We'd like one on the long lawn. There's nothing out there to stop the wind, and the whole city will be able to see if it goes wrong. I thought I should mention that.
mark|The People's Tower|okafor: This one's for everybody, so everybody gets a say. They agreed on two things: a whale tank, and a greenhouse on the very top. It took them a year.|+Whale tank;Greenhouse ! => grace: I got a picture with it! I'm sending it to my mom. She still thinks I just make copies.

= charleston | .31 | 2,.8 | 0 | 0 | porch | south
@ odette Miss Odette|#7a4a30|#d9d4cf|#e0a030|bun
@ beau Beau|#edc3a0|#b9854a|#3f6f9a|cap
tall|Come sit down|odette: You've been on that boat all night, so sit down and have something cold. Then you can build me thirty-four stories. In that order.
calm|Afternoon nap|odette: My husband naps from two to four. He's done it for fifty years and nothing's ever woken him up. Let's not be the first.
order|Fresh off the boat|beau: I catch the shrimp and my sister cooks them. She wants a fancy restaurant, and I want a whale tank under it. I don't have a whale. I just think it'd look good.|Fancy restaurant > Whale tank
rescue|After the storm|beau: The storm came through on Tuesday and took most of my dock. It left me this. I'd rather it had left the dock.|R Family flat,Juice stand,Whale tank
fixed|The estate sale|odette: My great-aunt left me all this, and she put it in writing that none of it gets sold. She was like that.|Grandma's parlor,Flower shop,Haunted hotel,Tailor,Greenhouse,Bakery
race|The other porch|odette: Mrs. Hadley next door is putting up a building, and she's told the entire church hers will be finished first. I'm a patient woman, but not about this.|odette:Mrs. Hadley
side|Out on the sandbar|beau: There's a little island that's only there at low tide. I'm not saying it's a good idea. I'm saying nobody's ever done it.
mark|Harbor House|odette: I'd like a place where the whole street can sit out of an evening. Jazz club in the middle, and the flower shop somewhere over it, so it smells nice when the doors are open.|Flower shop > Jazz club => odette: Well, now. I'm going to be out on that porch every night until they make me come in.

= miami | .32 | 2,1 | 0 | 0 | deco | tropic
@ yolanda Yolanda|#b97a50|#2a1d22|#d84a86|long
@ rene Don Rene|#d9a07a|#e8e2da|#f4ead6|bald
tall|Ocean view|yolanda: Every apartment I've looked at says "ocean view" and then you have to lean out of the bathroom window. Get me up high enough that it's true.
order|Dance till breakfast|yolanda: My dance studio opens at ten at night. People come out at six in the morning and they're starving, so put the bakery right underneath.|Dance studio ^ Bakery
calm|Don Rene's move|rene: We've been playing this game of dominoes since 1994. They're all standing on their ends. You understand what I'm asking you.
fixed|The cruise left without them|yolanda: The cruise ship was too heavy, so they left these on the dock. Free floors! We just have to use all of them, or I have to pay for parking.|Roller coaster,Juice stand,Dance studio,Hot dog stand,Arcade,Fancy restaurant
race|Mercer on the beach|mercer: Lovely spot. I'm putting up forty stories of glass right in front of your view. Should be done by lunch. // yolanda: Oh, I don't like him at all.|mercer
rescue|Built on a bet|rene: My nephew built this because somebody told him he couldn't. I have to be honest, they were nearly right.|L Juice stand,Penthouse,Aviary
side|Hurricane season|rene: The radio says there's a big storm tonight. My neighbors are putting boards on their windows. And you want to build? I'll bring a chair, I have to see this.
mark|The Flamingo|yolanda: Everything here's pink, so I want it to have a name people remember. Aviary somewhere in it for the birds, and a penthouse on the very top with a party already going on.|+Aviary;Penthouse ! => rene: Good. Now it's your move. No, in the game, sit down.

= atlanta | .33 | 3,1 | 0 | 0 | glass | south
@ keisha Keisha|#6f432c|#1f1a1f|#2f9a9a|bun
@ barnes Coach Barnes|#8a5638|#5a5350|#c8453a|cap
tall|Delayed again|keisha: I work at the airport, so I know everybody in this city is late for something. Thirty-five stories, and take the time you need. It'll make a nice change.
fixed|Unclaimed baggage|keisha: You wouldn't believe what people leave at an airport. Somebody checked in a bowling alley and never came back for it.|Bowling alley,Tailor,Cat hotel,Diner,Jazz club,Studio flat,Arcade
order|Home court|barnes: My kids practice in a parking lot. Get them a real court, and put a popcorn factory above it. Nobody comes to the games for the basketball, I've made my peace with that.|Popcorn factory > Basketball court
calm|Please remain seated|keisha: There's a control tower next door and they say your crane's making them nervous. Could you do this one very smoothly? They've asked twice.
rescue|Second string|barnes: I let the team try building this themselves. Good effort. Terrible building. We're going to talk about it on Monday.|R Basketball court,Popcorn factory,Hot dog stand
race|Fourth quarter|barnes: The other school's building a gym too. I told my kids it isn't about winning. Don't tell them, but it's a bit about winning.|barnes:the other school
side|End of the runway|keisha: The cheapest land in the city is at the end of the runway. You get a big push of wind every time one takes off, and one takes off every minute.
mark|Peachtree Point|barnes: Three things in this town get people out of the house: a game, a movie and something to eat. Put a cinema in it and a basketball court above that, and I'll sort out the food.|Basketball court > Cinema => keisha: The pilots are using it to find the runway. I don't think they were supposed to tell me that.

= nashville | .33 | 4,1.3 | 0 | 0 | rows | green
@ june June|#f2cdb0|#c9853f|#3f6f9a|long
@ hank Hank|#e6b48c|#8d8782|#7a5a3c|cap
tall|First verse|june: I moved here with a guitar and two hundred dollars. I've still got the guitar. Could you build me something I could write a song about?
calm|One take|june: I've got the studio for one hour and I can only afford the one. If the floor shakes on the last note, that's the record.
order|Upstairs, downstairs|hank: I fix instruments, and I need it quiet. My brother runs a jazz club, and he needs me to stop complaining. Put a library or something between us. Fine, a print shop. Anywhere above him.|Print shop > Jazz club
rescue|A sad song|june: My ex built this. It leans, it creaks, and it was never finished. I already wrote the song, I just need the building gone. Or fixed. Fixed would be a better ending.|L Studio flat,Jazz club,Tailor
race|Battle of the bands|june: There's another band that wants our spot, and the owner says whoever gets a roof up first can have it. They've got a drummer who used to be a roofer.|june:the other band
fixed|The tour bus|hank: The band broke up, and they left everything in my yard. I'm too old to have a yard full of a band.|Noodle bar,Dance studio,Haunted hotel,Flower shop,Jazz club,Pizza kitchen
side|The high lonesome|hank: There's a hill outside town that whistles when the wind hits it. Key of G. Hard place to build, but it's always in tune.
mark|The Song House|june: I want a place where anybody can walk in and play. Jazz club on the very top, so you can hear it all over town, and a diner somewhere below for when they're done.|+Diner;Jazz club ! => june: I finished the song. It's got a happy ending now, and I didn't even have to make it up.

= stlouis | .34 | 3,1.1 | 0 | .12 | arch | green
@ gus Captain Gus|#f0c6a2|#e8e2da|#2f4a73|cap
@ thea Thea|#b97a50|#4a2b20|#5f9f62|puffs
tall|Mud on your boots|gus: That's river mud you're standing on. It's soft, so if your building starts to lean, it'll sink that way a little. Keep her level and you'll be fine.
order|Frozen custard|thea: I make custard, and in August the line goes around the block. Put a whale tank above the shop. I mean a bakery. A bakery with a whale tank above it. People need something to look at.|Whale tank > Bakery
fixed|Cargo for somebody|gus: I've been hauling these up and down the river since spring, and nobody's ever at the dock to sign for them. You've got hands. You'll do.|Meteorite museum,Beehives,Print shop,Family flat,Diner,Whale tank
calm|Brain surgery|thea: My sister's a surgeon, and the hospital's right behind this lot. She says it's a long one today and she'd like the ground to stay where it is.
rescue|High water|gus: The river came up last month and had a go at this one. It's stubborn, though. I like that in a building.|R Diner,Family flat,Print shop
race|Steamboat race|gus: Old Captain Pruitt says his side of the river builds faster. He's been wrong about everything since 1981, and I'd like to keep it going.|gus:Captain Pruitt
side|Halfway across|gus: There's an island in the middle of the river, and it's all mud. I've wanted to see a tower on it since I was nine.
mark|Gateway Tower|thea: People come here on their way to somewhere else. I'd like one reason for them to stay the night. Roller coaster in it, and a family flat somewhere above, for whoever's brave enough to live there.|Family flat > Roller coaster => gus: Go on downriver with me. New Orleans by Friday, if you don't mind sleeping next to a mule.

= neworleans | .34 | 3,1 | 0 | .18 | balcony | south
@ celeste Celeste|#8f5a3c|#3a2a24|#8a5fa8|long
@ al Big Al|#5f3a26|#2a2020|#e0a030|cap
tall|Below the river|celeste: The river's up there and we're down here, so nothing in this city stays straight for long. Don't worry about it. We don't.
order|Powdered sugar|celeste: I want my bakery right on top of a jazz club. The music comes up through the floor, and the sugar comes down through the ceiling. It works for everybody.|Bakery ^ Jazz club
rescue|It was like this when I got here|al: Everybody says this one's haunted. I lived in it for a year and the only strange thing was that my soup was always crooked.|L Haunted hotel,Bakery,Dance studio
calm|Sleeping it off|celeste: It's the morning after the parade. The whole street's asleep, some of them on the street. Let's not wake anybody.
fixed|Costume trunk|al: The parade's over, and somebody's got to put all this somewhere. We had a vote while you were asleep.|Haunted hotel,Dance studio,Tailor,Flower shop,Jazz club,Popcorn factory,Cat hotel
race|Two brass bands|al: The band on the next block says they're louder than us, and that's true. But they also say they're faster, and I won't have that.|al:the band on the next block
side|The crooked lot|al: I own a lot where you can put down a marble and it'll roll to the river by itself. I've done it. It took four minutes.
mark|The Second Line|celeste: We want the whole parade in one building. Dance studio, and a jazz club somewhere above it, and please make it tall. I want them to hear it in Texas.|Jazz club > Dance studio => al: That's how you do it! Everybody out in the street! No, really, it's a parade now, you've got to come.

= sanantonio | .35 | 4,1.2 | 0 | 0 | mission | desert
@ carmen Carmen|#c98a5e|#2b2024|#e0553a|long
@ wes Wes|#dca57c|#7b4a2a|#7a5a3c|cap
tall|Down by the river|carmen: I drive one of the river boats. I point at buildings all day and tell people stories about them. Give me a new one to point at.
order|A proper breakfast|wes: I get up at four, and nothing's open. I'd like a diner, and a tailor somewhere above it. I've had these pants since high school.|Tailor > Diner
calm|Wedding on the water|carmen: There's a wedding on my boat right now. The cake's got five layers, and it's standing up in the middle of the boat with nothing holding it.
race|Faster than a horse|wes: My neighbor says there's nothing on my ranch that's fast. I said I know some builders. So that's where we are.|wes:Wes's neighbor
rescue|The bull got loose|wes: It was straight until the bull leaned on it. He's sorry. Well, he's a bull, so I don't know that he's sorry.|R Flower shop,Diner,Popcorn factory
fixed|Fiesta supplies|carmen: The party's been moved to next year, and I've got a boat full of it. If I take it home, my mother's going to ask questions.|Hot dog stand,Dance studio,Juice stand,Roller coaster,Pizza kitchen,Flower shop
side|Nothing for miles|wes: I've got land way out past the last fence. Only thing between here and Canada is the wind, and it comes through every day.
mark|Lone Star Lookout|wes: I want to be able to see my whole ranch without getting on a horse. Drive-in movies somewhere in it, and a penthouse on the very top with a good chair.|+Drive-in movies;Penthouse ! => carmen: I've already got a story for the tour. I made it a bit more exciting. There's an alligator in it now.

= denver | .36 | 3,1.3 | 1.5 | 0 | peaks | snow
@ skye Skye|#f0c6a2|#b5622f|#3f9a8a|puffs
@ hahn Dr. Hahn|#ecc49c|#8b8580|#5b7fa8|bun
tall|A mile up already|skye: You might feel out of breath. That's normal, there's less air up here. There's plenty of wind, though, so I guess it evens out.
order|Weather permitting|hahn: I forecast the weather, and I need my newsroom above a greenhouse. If the plants look worried, I know it's going to snow. I wouldn't tell my boss that.|Newsroom > Greenhouse
calm|Snow on the roof|skye: There's a whole lot of snow sitting on that mountain, and it's thinking about coming down. So no banging, no dropping, and nobody sneeze.
rescue|Base camp|skye: My climbing club built this one. We're great at going up things. It turns out that isn't the same as building them.|R Student digs,Basketball court,Greenhouse
fixed|Ski season's over|hahn: The ski lodge is clearing out for the summer. They gave me the lot, and they were already driving away when I said I didn't want it.|Noodle bar,Arcade,Fancy restaurant,Studio flat,Cinema,Cat hotel
race|To the summit|skye: My brother and I race each other up everything. Mountains, stairs, you name it. He's on that one over there. Go!|skye:Skye's brother
side|Above the trees|hahn: I need a weather station where the weather actually happens. You'll get a strong gust on every floor. I know that because I checked.
mark|The Fifteenth Peak|skye: I've climbed all the big ones, so I need a new one. Put a dragon's nest in it. My niece asked for that, and she's six, so it isn't up for discussion. Dr. Hahn's newsroom goes on the very top.|+Dragon's nest;Newsroom ! => hahn: It's tall enough to have its own weather. I'm going to have to get a bigger map.

= saltlakecity | .36 | 3,1.1 | 0 | .12 | peaks | desert
@ amos Amos|#e9bd98|#d8d4cf|#5b6b4a|bald
@ lena Dr. Lena Park|#ecc49c|#2a2426|#c98a3e|short
tall|Salt of the earth|amos: My family's been digging salt here for four generations. It's good solid ground, mostly. Just don't lean on the bits that look wet.
fixed|What we dug up|lena: I dig up dinosaurs, but this week we hit a storage unit. It was all very well preserved. Please use every floor, I've got it all labeled.|Meteorite museum,Wizard's study,Grandma's parlor,Dragon's nest,Dentist,Bowling alley
calm|A hundred and fifty million years old|lena: I've got a whole skeleton laid out on the floor, and none of it's glued yet. Please think of me every time you let go of something.
order|Pass the salt|amos: I supply every pizza kitchen in the state. I'd like to live right on top of one. A family flat will do me fine.|Family flat ^ Pizza kitchen
rescue|It sank a bit|amos: I told them that was the lake bed. They said it looked dry. It does look dry, I'll give them that.|L Pizza kitchen,Dentist,Meteorite museum
race|Bone against bone|lena: There's another museum that wants my dinosaur. Whoever has a building ready first gets to keep him. His name's Gerald.|lena:the other museum
side|Out on the flats|amos: It's white and flat in every direction, and it looks lovely. It's also soft as porridge. People come out here to race cars and go home without them.
mark|Gerald's House|lena: Gerald needs a home, and he's ninety feet long. Put a meteorite museum in there so he's got something to look at. That's a joke. Put the clock works somewhere above it. That isn't.|Clock works > Meteorite museum => lena: He fits! His tail's out of the window, but he fits. Nobody tell the fire department.

= lasvegas | .37 | 2,1 | 0 | 0 | neon | desert
@ vince The Great Vince|#edc3a0|#2b2220|#5a4a78|slick
@ dottie Dottie|#f1cbae|#e39a6a|#d84a86|bun
tall|For my first trick|vince: Ladies and gentlemen, an empty lot! And in a moment, a tower! I've told everybody it's magic, so if you could stay behind the curtain, that'd be a big help.
order|Married by noon|dottie: I do forty weddings a day. I'd like a flower shop in the building, and a tailor somewhere above it. You'd be amazed how many people turn up with neither.|Tailor > Flower shop
calm|House of cards|vince: I'm going for the world record, and I'm on the last two cards. Don't drop anything near me. In fact, don't breathe.
race|Across the strip|mercer: Forty stories, all gold, and I've booked the fireworks already. What have you got? // dottie: They've got manners, for a start.|mercer
fixed|The casino closed|dottie: They shut down the old place and told us to take what we liked. I took all of it. I've never been good at that sort of thing.|Arcade,Fancy restaurant,Jazz club,Roller coaster,Popcorn factory,Studio flat
rescue|The disappearing tower|vince: It was supposed to vanish, and it only went halfway. The audience clapped, but I could tell they were being nice.|R Wizard's study,Arcade,Popcorn factory
side|Double or nothing|vince: They'll let me keep the lot if you can build on it during a desert storm, without missing a single question. If you can't, I have to give back the rabbit.
mark|The Big Finish|vince: I want the tower that ends the show. Roller coaster inside, and a wizard's study on the very top. It's for me. I'm the wizard.|+Roller coaster;Wizard's study ! => vince: Did you hear that? They were standing up! Well, a lot of them were already leaving, but they did it standing up.

= phoenix | .37 | 4,1.5 | 0 | 0 | mesa | desert
@ marisol Marisol|#b97a50|#3a2420|#5f9f62|puffs
@ earl Earl|#dca57c|#e8e2da|#d9a24a|cap
tall|A dry heat|earl: It's a hundred and eight today, but it's a dry heat. That's what we say so people will keep moving here. Thirty-six stories, and drink some water.
order|Don't touch those|marisol: I grow cactus, and I need a greenhouse with a dentist somewhere above it. You'd be surprised how many people try to take a bite.|Dentist > Greenhouse
calm|Lizard eggs|marisol: There's a nest right at the edge of the lot, and they're due to hatch today. The mother's watching you, and she hasn't blinked since you got here.
fixed|Yard sale|earl: I've retired four times now, and every time I buy a hobby. My wife says it all goes today, or I go with it.|Beehives,Bowling alley,Aviary,Print shop,Juice stand,Wizard's study
rescue|Melted|earl: They left it standing in the sun all summer with nobody looking after it. I won't say it melted. But look at it.|L Bowling alley,Tailor,Beehives
race|Before it gets hot|marisol: There's a crew across the road that starts at five in the morning. If they get a roof on before us, they get the shade, and I've seen what people here will do for shade.|marisol:the crew across the road
side|Dust storm|earl: You see that brown wall on the horizon? That's not a hill. You've got about ten minutes, and it's going to blow the whole time.
mark|The Shade|marisol: I want a tower so tall that the whole neighborhood gets some shade out of it. Greenhouse in there somewhere, and a juice stand on the very top for whoever makes it up.|+Greenhouse;Juice stand ! => earl: I'm standing in the shade. In Phoenix, in July. I might cry, but I can't spare the water.

= losangeles | .38 | 4,1 | 0 | 0 | palms | tropic
@ bianca Bianca|#e8b78f|#2a1d22|#3a3a44|short
@ kenji Kenji|#ecc49c|#2b2220|#e0a030|cap
tall|Take one|bianca: I'm shooting a movie about two builders and a crane. I don't have actors, a script or a crane, so I'm just going to follow you around. Ignore me.
order|The long way to work|kenji: It takes me two hours to go six miles. So I want to live at work. Put a studio flat right on top of the arcade, and I'll never have to get on the freeway again.|Studio flat ^ Arcade
calm|Quiet on set|bianca: We're recording a whisper. It's a very important whisper, and we've done it thirty-one times. Do you think you could build quietly?
race|The sequel|bianca: Another studio's making the same movie, and they've got a bigger crane. If they wrap first, nobody's going to watch mine.|bianca:the other studio
fixed|The prop house|bianca: These are all from movies you've seen. Well, movies I've seen. They need them out of the warehouse, and they're very sentimental about it.|Haunted hotel,Dragon's nest,Cinema,Tailor,Diner,Wizard's study
rescue|Just for the camera|kenji: They built it to look like it was falling over, for a disaster movie. They did a really good job. Too good. Now somebody wants to rent it.|R Studio flat,Cinema,Dragon's nest
side|Fault line|kenji: I found a cheap lot. The guy selling it wouldn't step onto it himself, and he was talking pretty fast. It's got a slope, too.
mark|The Premiere|bianca: We need somewhere to show the movie. Cinema in the building, and a popcorn factory right on top of it, so it comes down a chute. I've drawn the chute, don't worry about the chute.|Popcorn factory ^ Cinema => bianca: They liked it! One of them asked who played the builders. I told him you were unknown, but very natural.

= sanfrancisco | .39 | 3,.9 | 2 | 0 | bay | green
@ mei Mei|#ecc49c|#3a2c26|#c8453a|bun
@ arlo Arlo|#efc4a0|#a9753c|#7d4c70|long
tall|All uphill|arlo: I drive one of the cable cars. I've gone up and down the same hill for nineteen years. Nothing here's level, so check which way you're tipping before you start.
calm|Sourdough|mei: This starter's a hundred and sixty years old. My great-great-grandmother brought it here, and it does not like being moved around. Please be polite to it.
order|Sun's out somewhere|mei: The fog never gets above the twentieth floor. So I'd like a greenhouse, and it has to go somewhere above my bakery, where there's actually some sun.|Greenhouse > Bakery
rescue|Rolled into place|arlo: The brakes went on a delivery truck at the top of the hill, and this is where it all stopped. Somebody put a door on it and started charging rent.|L Bakery,Student digs,Arcade
fixed|The roommates|arlo: There are seven of us in one apartment, and we've decided to stay friends by not living together. Same building, different floors. That's the deal.|Student digs,Cat hotel,Noodle bar,Beehives,Arcade,Dance studio,Studio flat
race|Who's got the better view|mei: There's a man building across the street, and he's going to block my view of the bridge. Unless we block his first. I'm not proud of it.|mei:the man across the street
side|The crookedest street|arlo: You know that street with all the bends in it? There's an empty lot on the fourth one. I go past it every day, and I still feel sick every time.
mark|Above the Fog|mei: I want one building that sticks out of the top of the fog, so you can see where the city is. Whale tank down in the gray part, and the greenhouse on the very top, in the sun.|+Whale tank;Greenhouse ! => arlo: I took the car up this morning and everything was gray. And then there it was, way up in the sunshine. I rang the bell for it.

= portland | .39 | 3,1 | 0 | .1 | bridges | green
@ fern Fern|#f2cdb0|#6b8f5a|#8a6a4a|short
@ otis Otis|#7a4a30|#4a4444|#3f6f9a|bald
tall|It's only rain|fern: It isn't really raining. This is more of a mist. We only call it rain when you can't see your own bike. Shall we start?
order|A very large bookshop|otis: I've got a million books and nowhere to put them. A print shop would do it, as long as there's somewhere with coffee right on top. A diner's fine, if they promise not to spill.|Diner ^ Print shop
calm|The quiet car|otis: There's a reading group in the lobby, and they're forty pages from the end. Somebody's about to find out who did it.
fixed|Everything's been reused|fern: I only build with things that have been used before. I found all these on the side of the road, and it'd be a shame to waste any of them.|Beehives,Greenhouse,Tailor,Juice stand,Cat hotel,Print shop,Pizza kitchen
race|Two wheels|fern: My roommate's building hers out of bicycles. I told her it wouldn't work, and she's on the ninth floor already.|fern:Fern's roommate
rescue|Mushrooms|otis: It's been a wet year, and this one's a bit soft at the bottom. There are mushrooms on the second floor. Fern says they're the good kind.|R Print shop,Greenhouse,Noodle bar
side|In the woods|fern: There's a clearing out in the forest, and the trees said it was okay. I asked. The ground's very soft, and it's been raining since October.
mark|The Treehouse|fern: I want a building that feels like a tree. Aviary in it for the birds, and beehives on the very top. Otis has asked me to say he also wants a chair.|+Aviary;Beehives ! => otis: I got my chair. I've been sitting up there all day, and a bird has made friends with my hat.

= seattle | .4 | 2,.8 | 0 | 0 | needle | green
@ ingrid Ingrid|#f2cdb0|#e0b860|#3f7a5a|long
@ raj Raj|#b97a50|#1f1a1f|#d9822b|cap
tall|Coffee first|ingrid: I can't talk about the building until I've had my coffee. All right, now I can. Thirty-eight stories, please, and the view should be of the water.
calm|Foam art|ingrid: I'm in the final of the latte championship. I'm pouring a swan. It's going very well so far, and I'd like it to keep having a neck.
order|Catch!|raj: I throw fish for a living. I stand at the top and my partner stands at the bottom. So I need a fancy restaurant, and a whale tank somewhere below it. I'll do the rest.|Fancy restaurant > Whale tank
rescue|Version one|ingrid: A software company built this. They said they'd fix it in the next version, and then they all went to work somewhere else.|L Arcade,Newsroom,Studio flat
fixed|Wet season|raj: The warehouse roof has been leaking since September, so all this needs somewhere dry to go. I've been keeping it under one umbrella.|Noodle bar,Newsroom,Whale tank,Flower shop,Penthouse,Dentist
race|Mercer's new app|mercer: I've got an app that builds the tower for me. I don't even have to be here. I only came to watch your face. // raj: Can I throw a fish at him?|mercer
side|On the water|raj: They live on boats here, so why not build on one? It's tied up at both ends. It does move a bit when the ferry goes by, and the ferry goes by a lot.
mark|The Lighthouse|raj: The boats can't see a thing when the clouds come down. Give them something to aim for. Newsroom in the middle, and the penthouse on the very top with every light on.|+Newsroom;Penthouse ! => ingrid: I can see it from my boat. I can see it from everywhere. I might have to buy a curtain.

= anchorage | .41 | 2,1.2 | 0 | 0 | peaks | snow
@ noah Noah|#c98a5e|#2b2024|#c8453a|cap
@ ruth Aunt Ruth|#b97a50|#cfc9c4|#5b7fa8|bun
tall|Mind the moose|noah: I fly the mail plane. If a moose walks onto the site, don't argue with him, just have your lunch and wait. They always leave in the end.
order|Dogs first|ruth: I've got fourteen sled dogs, and they eat before I do. There isn't a dog hotel, so the cat hotel will have to do. Nobody tell them. Put a bakery somewhere above it, that one's mine.|Bakery > Cat hotel
calm|Thin ice|noah: I've parked the plane on the lake, and the ice is making a noise. I'm sure it's fine. Could you put things down gently until I've moved it?
fixed|The last boat before winter|ruth: This came on the last boat, and there won't be another until spring. Whatever you don't use, we'll be looking at all winter.|Cat hotel,Cinema,Bakery,Tailor,Family flat,Greenhouse,Arcade
rescue|The snow melted|noah: It was built in February, and it was perfectly straight in February. Then it turned out that one side of it was standing on snow.|R Family flat,Bakery,Haunted hotel
race|The big race|ruth: My cousin and I have raced dogs against each other for thirty years. This year we're both too old, so we're racing you.|ruth:Ruth's cousin
side|Midnight sun|noah: It's light all night up here in June, so nobody's ever going to tell you to stop. The wind doesn't stop either. I'll bring you a sandwich at three.
mark|The North Tower|ruth: In the winter the lights come out, green ones, right across the sky. I'm too old to stand in the snow for them now. Put a cinema in there for the rest of the year, and a greenhouse on the very top, so I can sit in the warm and look up.|+Cinema;Greenhouse ! => ruth: They came out last night. I had a blanket and a cup of tea, and all fourteen dogs. Thank you.

= honolulu | .42 | 2,1 | 0 | .1 | island | tropic
@ kai Kai|#a86d47|#2a1d18|#3f9a8a|short
@ leilani Auntie Leilani|#b97a50|#4a4040|#d84a86|bun
tall|No rush|kai: You came all the way out here, and you want to start working? The waves are good until ten. All right, all right. But after this one you're getting in the water.
order|Shave ice|leilani: I want a juice stand, and my dance studio somewhere above it. The girls practice all afternoon, and then they come down the stairs like a herd of elephants.|Dance studio > Juice stand
calm|Turtle on the beach|kai: See that rock? That's not a rock, that's a turtle, and she's asleep. We don't wake them up. We just work around her, nice and quiet.
fixed|The container ship|leilani: Everything here comes on a boat, and sometimes it's the wrong boat. Somebody in Ohio has my sofa. So this is what we've got, and we're going to be grateful.|Juice stand,Bowling alley,Flower shop,Diner,Aviary,Jazz club,Dance studio
rescue|Surf's up|kai: My friends were building this one, and then the surf came up. They said they'd be right back. That was in March.|L Dance studio,Diner,Juice stand
race|Cousins|leilani: I've got sixty-two cousins on this island, and every one of them says he can build. This one's got a truck, so we have to take him seriously.|leilani:Leilani's cousin
side|The old volcano|kai: It hasn't done anything for a very long time. The ground's all loose, though, and the wind comes over the edge like you wouldn't believe. Great view.
mark|The End of the Road|leilani: This is as far as you can go and still be home. So it ought to be a good one. Whale tank in it, and a flower shop on the very top. I'll make a lei for the building. // dolores: Twenty-five cities. I only ever planned on the one.|+Whale tank;Flower shop ! => leilani: You finished a whole country, and you've still got sand on your boots. Come and eat. Everybody's here. // dolores: I've been looking at the map. There's an awful lot of it left.
`};

// the towers in a level get taller and the goals get harder with the city's number (e) and the kind of job
const TS_SHAPE = {tall: [0, 0], order: [.04, 2], calm: [.03, 0], fixed: [.1, 0], rescue: [.09, 8], race: [.1, 7], side: [.22, 3], mark: [.13, 22]};
function tsRead(land, text){
  let c = null, E, W, lean, soft, n = 0; const P = s => s.split('|').map(x => x.trim()), talk = s => s.split(' // ').map(x => { const i = x.indexOf(': '); return [x.slice(0, i).trim(), x.slice(i + 2).trim()]; });
  for (const line of text.replace(/'/g, '’').split('\n')){
    if (!line.trim()) continue; const a = P(line.slice(line[0] === '=' || line[0] === '@' ? 1 : 0));
    if (line[0] === '='){ c = a[0]; n++; E = +a[1]; W = a[2] && a[2] !== '-' ? a[2].split(',').map(Number) : null; lean = +a[3] || 0; soft = +a[4] || 0; TS_LEVELS[c] = []; TS_LOOK[c] = [a[5], a[6]]; continue; }
    if (line[0] === '@'){ const i = a[0].indexOf(' '); TS_WHO[a[0].slice(0, i)] = [a[0].slice(i + 1), ...a.slice(1)]; continue; }
    const [kind, name, said, more = ''] = a, [say, after] = said.split(' => '), [what, after2] = more.split('=>').map(x => x.trim()), i = TS_LEVELS[c].length, s = TS_SHAPE[kind], T = Math.round((26 + E * 26) / 1) + s[1], way = (i + n) % 2 ? 1 : -1, L = {kind, e: +(E + s[0]).toFixed(3), n: name, say: talk(say), job: {}, stars: []};
    if (kind !== 'fixed') L.job.tall = T; if (kind === 'calm') L.job.calm = 1; if (kind === 'rescue') L.job.level = 1.2;
    if (['order', 'mark'].includes(kind) || kind === 'side' && what) L.job.order = what.split(';').map(x => x.trim()).map(x => x[0] === '+' ? ['has', x.slice(1).trim()] : x.endsWith('!') ? ['top', x.slice(0, -1).trim()] : x.includes('^') ? ['on', ...x.split('^').map(y => y.trim())] : ['above', ...x.split('>').map(y => y.trim())]);
    if (kind === 'fixed') L.fixed = what.split(',').map(x => x.trim());
    if (kind === 'rescue'){ const d = what[0] === 'L' ? -1 : 1; L.start = what.slice(2).split(',').map((x, k) => [x.trim(), d * [1.8, 3.4, 4.6][k]]); L.lean = d * 3.9; }
    if (kind === 'race'){ const [who, nm] = what.split(':'); L.rival = {who: who.trim(), ...(nm ? {n: nm.trim()} : {}), acc: .79 + E * .08, hand: .112}; }
    if (W) L.wind = {every: kind === 'side' ? 1 : W[0], f: +(W[1] * (kind === 'calm' ? .85 : kind === 'side' ? .9 : 1)).toFixed(2)}; if (soft) L.soft = kind === 'side' ? soft + .1 : soft; if (lean && !L.start) L.lean = lean * way; if (kind === 'side') L.lean = (lean + 1.4) * way;
    L.stars = {tall: [['slip'], ['smart', 1]], order: [['smart', 1], ['tall', T + 10]], calm: [['steady'], [i % 2 ? 'slip' : 'smart', 1]], fixed: [['smart', 1], ['steady']], rescue: [['slip'], ['few', 4]], race: [['slip'], ['smart', 1]], side: [['smart', 0], i % 2 || n % 2 ? ['steady'] : ['tall', T + 10]], mark: [['smart', 1], ['tall', T + 9]]}[kind];
    const end = after || after2; if (end) L.after = talk(end); TS_LEVELS[c].push(L);
  }
}
const TS_LOOK = {};   // what each city looks like: [its street, its ground]
for (const k in TS_TEXT) tsRead(k, TS_TEXT[k]);
// what's built, in the order you go through it
const TS_CITIES = TS_LANDS.flatMap(l => l.cities.filter(c => TS_LEVELS[c.id]).map(c => c.id));
if (typeof module !== 'undefined') module.exports = {TS_TEXT, TS_LOOK, TS_CITIES};
