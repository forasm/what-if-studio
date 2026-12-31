import {whoosh,voice,pop,wood,save} from '../sfx.mjs'
const length=4
const q=length/4
whoosh(.06*q,1.25*q,.24)
voice(1.52*q,260,.24*q,.13,1.35)
whoosh(1.96*q,.23*q,.28)
pop(2.25*q)
voice(2.48*q,365,.27*q,.18,1.8)
wood(3.21*q,.95)
voice(3.53*q,274,.24*q,.12,.61)
save(length)
