import type { CityData, CityName } from '../types';

export const citiesData: Record<CityName, CityData> = {
  Mumbai: {
    id: 'c_mum',
    name: 'Mumbai',
    state: 'Maharashtra',
    lat: 19.0760,
    lng: 72.8777,
    zoom: 13,
    totalParkingLots: 1240,
    smartSensorsDeployed: 8500
  },
  Delhi: {
    id: 'c_del',
    name: 'Delhi',
    state: 'Delhi NCR',
    lat: 28.6139,
    lng: 77.2090,
    zoom: 13,
    totalParkingLots: 1560,
    smartSensorsDeployed: 12200
  },
  Bengaluru: {
    id: 'c_blr',
    name: 'Bengaluru',
    state: 'Karnataka',
    lat: 12.9716,
    lng: 77.5946,
    zoom: 13,
    totalParkingLots: 980,
    smartSensorsDeployed: 6400
  },
  Ahmedabad: {
    id: 'c_amd',
    name: 'Ahmedabad',
    state: 'Gujarat',
    lat: 23.0225,
    lng: 72.5714,
    zoom: 13,
    totalParkingLots: 620,
    smartSensorsDeployed: 3100
  },
  Surat: {
    id: 'c_srt',
    name: 'Surat',
    state: 'Gujarat',
    lat: 21.1702,
    lng: 72.8311,
    zoom: 13,
    totalParkingLots: 450,
    smartSensorsDeployed: 2100
  },
  Navsari: {
    id: 'c_nav',
    name: 'Navsari',
    state: 'Gujarat',
    lat: 20.9467,
    lng: 72.9520,
    zoom: 14,
    totalParkingLots: 85,
    smartSensorsDeployed: 320
  },
  Pune: {
    id: 'c_pun',
    name: 'Pune',
    state: 'Maharashtra',
    lat: 18.5204,
    lng: 73.8567,
    zoom: 13,
    totalParkingLots: 780,
    smartSensorsDeployed: 4100
  },
  Hyderabad: {
    id: 'c_hyd',
    name: 'Hyderabad',
    state: 'Telangana',
    lat: 17.3850,
    lng: 78.4867,
    zoom: 13,
    totalParkingLots: 890,
    smartSensorsDeployed: 5200
  },
  Chennai: {
    id: 'c_che',
    name: 'Chennai',
    state: 'Tamil Nadu',
    lat: 13.0827,
    lng: 80.2707,
    zoom: 13,
    totalParkingLots: 810,
    smartSensorsDeployed: 4800
  },
  Vadodara: {
    id: 'c_vad',
    name: 'Vadodara',
    state: 'Gujarat',
    lat: 22.3072,
    lng: 73.1812,
    zoom: 13,
    totalParkingLots: 320,
    smartSensorsDeployed: 1500
  },
  Jaipur: {
    id: 'c_jai',
    name: 'Jaipur',
    state: 'Rajasthan',
    lat: 26.9124,
    lng: 75.7873,
    zoom: 13,
    totalParkingLots: 420,
    smartSensorsDeployed: 1800
  },
  Gandhinagar: {
    id: 'c_gan',
    name: 'Gandhinagar',
    state: 'Gujarat',
    lat: 23.2156,
    lng: 72.6369,
    zoom: 13,
    totalParkingLots: 210,
    smartSensorsDeployed: 800
  }
};
