/**
 * Birthplaces the birth chart can find without going online, the time zones
 * people most often need named plainly, and a reader for coordinates written
 * any common way ("39.10, -94.58", "39°05′59″N 94°34′42″W").
 */

export interface Place {
  name: string;
  /** State, province or country, for display and search. */
  region: string;
  lat: number;
  lon: number;
  tz: string;
}

type Row = [string, string, number, number, string];

const US: Record<string, string> = {
  AL: 'Alabama', AK: 'Alaska', AZ: 'Arizona', AR: 'Arkansas', CA: 'California', CO: 'Colorado', CT: 'Connecticut',
  DE: 'Delaware', DC: 'District of Columbia', FL: 'Florida', GA: 'Georgia', HI: 'Hawaii', ID: 'Idaho', IL: 'Illinois',
  IN: 'Indiana', IA: 'Iowa', KS: 'Kansas', KY: 'Kentucky', LA: 'Louisiana', ME: 'Maine', MD: 'Maryland',
  MA: 'Massachusetts', MI: 'Michigan', MN: 'Minnesota', MS: 'Mississippi', MO: 'Missouri', MT: 'Montana',
  NE: 'Nebraska', NV: 'Nevada', NH: 'New Hampshire', NJ: 'New Jersey', NM: 'New Mexico', NY: 'New York',
  NC: 'North Carolina', ND: 'North Dakota', OH: 'Ohio', OK: 'Oklahoma', OR: 'Oregon', PA: 'Pennsylvania',
  RI: 'Rhode Island', SC: 'South Carolina', SD: 'South Dakota', TN: 'Tennessee', TX: 'Texas', UT: 'Utah',
  VT: 'Vermont', VA: 'Virginia', WA: 'Washington', WV: 'West Virginia', WI: 'Wisconsin', WY: 'Wyoming',
  PR: 'Puerto Rico',
};

const E = 'America/New_York';
const C = 'America/Chicago';
const M = 'America/Denver';
const P = 'America/Los_Angeles';
const IN = 'Asia/Kolkata';

// [city, US state abbreviation or region, latitude, longitude, time zone]
const ROWS: Row[] = [
  // United States
  ['Birmingham', 'AL', 33.52, -86.8, C], ['Montgomery', 'AL', 32.38, -86.3, C], ['Mobile', 'AL', 30.69, -88.04, C],
  ['Huntsville', 'AL', 34.73, -86.59, C], ['Tuskegee', 'AL', 32.42, -85.69, C],
  ['Anchorage', 'AK', 61.22, -149.9, 'America/Anchorage'], ['Fairbanks', 'AK', 64.84, -147.72, 'America/Anchorage'],
  ['Juneau', 'AK', 58.3, -134.42, 'America/Juneau'],
  ['Phoenix', 'AZ', 33.45, -112.07, 'America/Phoenix'], ['Tucson', 'AZ', 32.22, -110.97, 'America/Phoenix'],
  ['Mesa', 'AZ', 33.42, -111.83, 'America/Phoenix'], ['Flagstaff', 'AZ', 35.2, -111.65, 'America/Phoenix'],
  ['Little Rock', 'AR', 34.75, -92.29, C], ['Pine Bluff', 'AR', 34.23, -92.0, C],
  ['Los Angeles', 'CA', 34.05, -118.24, P], ['San Diego', 'CA', 32.72, -117.16, P], ['San Jose', 'CA', 37.34, -121.89, P],
  ['San Francisco', 'CA', 37.77, -122.42, P], ['Oakland', 'CA', 37.8, -122.27, P], ['Sacramento', 'CA', 38.58, -121.49, P],
  ['Fresno', 'CA', 36.74, -119.79, P], ['Long Beach', 'CA', 33.77, -118.19, P], ['Bakersfield', 'CA', 35.37, -119.02, P],
  ['Riverside', 'CA', 33.95, -117.4, P], ['Stockton', 'CA', 37.96, -121.29, P], ['Compton', 'CA', 33.9, -118.22, P],
  ['Inglewood', 'CA', 33.96, -118.35, P], ['Vallejo', 'CA', 38.1, -122.26, P], ['Richmond', 'CA', 37.94, -122.35, P],
  ['Berkeley', 'CA', 37.87, -122.27, P], ['Pasadena', 'CA', 34.15, -118.14, P], ['Santa Ana', 'CA', 33.75, -117.87, P],
  ['Denver', 'CO', 39.74, -104.99, M], ['Colorado Springs', 'CO', 38.83, -104.82, M], ['Aurora', 'CO', 39.73, -104.83, M],
  ['Hartford', 'CT', 41.76, -72.69, E], ['New Haven', 'CT', 41.31, -72.92, E], ['Bridgeport', 'CT', 41.19, -73.2, E],
  ['Wilmington', 'DE', 39.74, -75.55, E], ['Dover', 'DE', 39.16, -75.52, E],
  ['Washington', 'DC', 38.91, -77.04, E],
  ['Miami', 'FL', 25.76, -80.19, E], ['Jacksonville', 'FL', 30.33, -81.66, E], ['Tampa', 'FL', 27.95, -82.46, E],
  ['Orlando', 'FL', 28.54, -81.38, E], ['Tallahassee', 'FL', 30.44, -84.28, E], ['Fort Lauderdale', 'FL', 26.12, -80.14, E],
  ['St. Petersburg', 'FL', 27.77, -82.64, E], ['Gainesville', 'FL', 29.65, -82.32, E], ['Pensacola', 'FL', 30.42, -87.22, C],
  ['Atlanta', 'GA', 33.75, -84.39, E], ['Savannah', 'GA', 32.08, -81.09, E], ['Augusta', 'GA', 33.47, -81.97, E],
  ['Macon', 'GA', 32.84, -83.63, E], ['Columbus', 'GA', 32.46, -84.99, E], ['Albany', 'GA', 31.58, -84.16, E],
  ['Honolulu', 'HI', 21.31, -157.86, 'Pacific/Honolulu'], ['Hilo', 'HI', 19.72, -155.08, 'Pacific/Honolulu'],
  ['Boise', 'ID', 43.62, -116.2, 'America/Boise'],
  ['Chicago', 'IL', 41.88, -87.63, C], ['Springfield', 'IL', 39.78, -89.65, C], ['Peoria', 'IL', 40.69, -89.59, C],
  ['Rockford', 'IL', 42.27, -89.09, C], ['East St. Louis', 'IL', 38.62, -90.15, C],
  ['Indianapolis', 'IN', 39.77, -86.16, 'America/Indiana/Indianapolis'],
  ['Fort Wayne', 'IN', 41.08, -85.14, 'America/Indiana/Indianapolis'], ['Gary', 'IN', 41.59, -87.35, C],
  ['Des Moines', 'IA', 41.59, -93.62, C], ['Cedar Rapids', 'IA', 41.98, -91.67, C], ['Davenport', 'IA', 41.52, -90.58, C],
  ['Wichita', 'KS', 37.69, -97.34, C], ['Topeka', 'KS', 39.05, -95.68, C], ['Kansas City', 'KS', 39.11, -94.63, C],
  ['Overland Park', 'KS', 38.98, -94.67, C], ['Lawrence', 'KS', 38.97, -95.24, C],
  ['Louisville', 'KY', 38.25, -85.76, 'America/Kentucky/Louisville'], ['Lexington', 'KY', 38.04, -84.5, E],
  ['New Orleans', 'LA', 29.95, -90.07, C], ['Baton Rouge', 'LA', 30.45, -91.19, C], ['Shreveport', 'LA', 32.53, -93.75, C],
  ['Lafayette', 'LA', 30.22, -92.02, C],
  ['Portland', 'ME', 43.66, -70.26, E], ['Augusta', 'ME', 44.31, -69.78, E],
  ['Baltimore', 'MD', 39.29, -76.61, E], ['Annapolis', 'MD', 38.98, -76.49, E], ['Silver Spring', 'MD', 38.99, -77.03, E],
  ['Boston', 'MA', 42.36, -71.06, E], ['Springfield', 'MA', 42.1, -72.59, E], ['Worcester', 'MA', 42.26, -71.8, E],
  ['Cambridge', 'MA', 42.37, -71.11, E],
  ['Detroit', 'MI', 42.33, -83.05, 'America/Detroit'], ['Grand Rapids', 'MI', 42.96, -85.67, 'America/Detroit'],
  ['Flint', 'MI', 43.01, -83.69, 'America/Detroit'], ['Lansing', 'MI', 42.73, -84.56, 'America/Detroit'],
  ['Ann Arbor', 'MI', 42.28, -83.74, 'America/Detroit'],
  ['Minneapolis', 'MN', 44.98, -93.27, C], ['St. Paul', 'MN', 44.95, -93.09, C], ['Duluth', 'MN', 46.79, -92.1, C],
  ['Jackson', 'MS', 32.3, -90.18, C], ['Gulfport', 'MS', 30.37, -89.09, C], ['Greenville', 'MS', 33.41, -91.06, C],
  ['Kansas City', 'MO', 39.1, -94.58, C], ['St. Louis', 'MO', 38.63, -90.2, C], ['Springfield', 'MO', 37.21, -93.29, C],
  ['Columbia', 'MO', 38.95, -92.33, C], ['Jefferson City', 'MO', 38.58, -92.17, C], ['Independence', 'MO', 39.09, -94.42, C],
  ['St. Joseph', 'MO', 39.77, -94.85, C],
  ['Billings', 'MT', 45.78, -108.5, M], ['Helena', 'MT', 46.59, -112.04, M], ['Missoula', 'MT', 46.87, -113.99, M],
  ['Omaha', 'NE', 41.26, -95.93, C], ['Lincoln', 'NE', 40.81, -96.7, C],
  ['Las Vegas', 'NV', 36.17, -115.14, P], ['Reno', 'NV', 39.53, -119.81, P],
  ['Manchester', 'NH', 42.99, -71.46, E], ['Concord', 'NH', 43.21, -71.54, E],
  ['Newark', 'NJ', 40.74, -74.17, E], ['Jersey City', 'NJ', 40.73, -74.08, E], ['Trenton', 'NJ', 40.22, -74.76, E],
  ['Camden', 'NJ', 39.93, -75.12, E], ['Paterson', 'NJ', 40.92, -74.17, E], ['Atlantic City', 'NJ', 39.36, -74.42, E],
  ['Albuquerque', 'NM', 35.08, -106.65, M], ['Santa Fe', 'NM', 35.69, -105.94, M], ['Las Cruces', 'NM', 32.31, -106.78, M],
  ['New York City', 'NY', 40.71, -74.01, E], ['Brooklyn', 'NY', 40.68, -73.94, E], ['The Bronx', 'NY', 40.84, -73.86, E],
  ['Queens', 'NY', 40.73, -73.79, E], ['Harlem', 'NY', 40.81, -73.95, E], ['Staten Island', 'NY', 40.58, -74.15, E],
  ['Buffalo', 'NY', 42.89, -78.88, E], ['Rochester', 'NY', 43.16, -77.61, E], ['Syracuse', 'NY', 43.05, -76.15, E],
  ['Albany', 'NY', 42.65, -73.76, E], ['Yonkers', 'NY', 40.93, -73.9, E],
  ['Charlotte', 'NC', 35.23, -80.84, E], ['Raleigh', 'NC', 35.78, -78.64, E], ['Greensboro', 'NC', 36.07, -79.79, E],
  ['Durham', 'NC', 35.99, -78.9, E], ['Winston-Salem', 'NC', 36.1, -80.24, E], ['Fayetteville', 'NC', 35.05, -78.88, E],
  ['Fargo', 'ND', 46.88, -96.79, C], ['Bismarck', 'ND', 46.81, -100.78, C],
  ['Columbus', 'OH', 39.96, -83.0, E], ['Cleveland', 'OH', 41.5, -81.69, E], ['Cincinnati', 'OH', 39.1, -84.51, E],
  ['Toledo', 'OH', 41.65, -83.54, E], ['Akron', 'OH', 41.08, -81.52, E], ['Dayton', 'OH', 39.76, -84.19, E],
  ['Youngstown', 'OH', 41.1, -80.65, E],
  ['Oklahoma City', 'OK', 35.47, -97.52, C], ['Tulsa', 'OK', 36.15, -95.99, C], ['Lawton', 'OK', 34.6, -98.39, C],
  ['Portland', 'OR', 45.52, -122.68, P], ['Salem', 'OR', 44.94, -123.04, P], ['Eugene', 'OR', 44.05, -123.09, P],
  ['Philadelphia', 'PA', 39.95, -75.17, E], ['Pittsburgh', 'PA', 40.44, -79.99, E], ['Harrisburg', 'PA', 40.27, -76.88, E],
  ['Allentown', 'PA', 40.61, -75.49, E], ['Erie', 'PA', 42.13, -80.09, E], ['Chester', 'PA', 39.85, -75.36, E],
  ['Providence', 'RI', 41.82, -71.41, E],
  ['Columbia', 'SC', 34.0, -81.03, E], ['Charleston', 'SC', 32.78, -79.93, E], ['Greenville', 'SC', 34.85, -82.4, E],
  ['Sioux Falls', 'SD', 43.54, -96.73, C], ['Rapid City', 'SD', 44.08, -103.23, M],
  ['Memphis', 'TN', 35.15, -90.05, C], ['Nashville', 'TN', 36.16, -86.78, C], ['Knoxville', 'TN', 35.96, -83.92, E],
  ['Chattanooga', 'TN', 35.05, -85.31, E],
  ['Houston', 'TX', 29.76, -95.37, C], ['Dallas', 'TX', 32.78, -96.8, C], ['San Antonio', 'TX', 29.42, -98.49, C],
  ['Austin', 'TX', 30.27, -97.74, C], ['Fort Worth', 'TX', 32.76, -97.33, C], ['El Paso', 'TX', 31.76, -106.49, M],
  ['Arlington', 'TX', 32.74, -97.11, C], ['Corpus Christi', 'TX', 27.8, -97.4, C], ['Beaumont', 'TX', 30.08, -94.13, C],
  ['Waco', 'TX', 31.55, -97.15, C], ['Lubbock', 'TX', 33.58, -101.86, C], ['Galveston', 'TX', 29.3, -94.8, C],
  ['Salt Lake City', 'UT', 40.76, -111.89, M], ['Provo', 'UT', 40.23, -111.66, M],
  ['Burlington', 'VT', 44.48, -73.21, E],
  ['Richmond', 'VA', 37.54, -77.44, E], ['Virginia Beach', 'VA', 36.85, -75.98, E], ['Norfolk', 'VA', 36.85, -76.29, E],
  ['Newport News', 'VA', 37.09, -76.47, E], ['Alexandria', 'VA', 38.8, -77.05, E], ['Roanoke', 'VA', 37.27, -79.94, E],
  ['Seattle', 'WA', 47.61, -122.33, P], ['Spokane', 'WA', 47.66, -117.43, P], ['Tacoma', 'WA', 47.25, -122.44, P],
  ['Charleston', 'WV', 38.35, -81.63, E],
  ['Milwaukee', 'WI', 43.04, -87.91, C], ['Madison', 'WI', 43.07, -89.4, C], ['Green Bay', 'WI', 44.51, -88.02, C],
  ['Cheyenne', 'WY', 41.14, -104.82, M], ['Casper', 'WY', 42.87, -106.31, M],
  ['San Juan', 'PR', 18.47, -66.11, 'America/Puerto_Rico'], ['Ponce', 'PR', 18.01, -66.61, 'America/Puerto_Rico'],
  // Canada
  ['Toronto', 'Ontario, Canada', 43.65, -79.38, 'America/Toronto'], ['Ottawa', 'Ontario, Canada', 45.42, -75.7, 'America/Toronto'],
  ['Montreal', 'Quebec, Canada', 45.5, -73.57, 'America/Toronto'], ['Vancouver', 'British Columbia, Canada', 49.28, -123.12, 'America/Vancouver'],
  ['Calgary', 'Alberta, Canada', 51.05, -114.07, 'America/Edmonton'], ['Edmonton', 'Alberta, Canada', 53.55, -113.49, 'America/Edmonton'],
  ['Winnipeg', 'Manitoba, Canada', 49.9, -97.14, 'America/Winnipeg'], ['Halifax', 'Nova Scotia, Canada', 44.65, -63.58, 'America/Halifax'],
  // The Caribbean and Latin America
  ['Havana', 'Cuba', 23.11, -82.37, 'America/Havana'], ['Santiago de Cuba', 'Cuba', 20.02, -75.82, 'America/Havana'],
  ['Kingston', 'Jamaica', 17.97, -76.79, 'America/Jamaica'], ['Montego Bay', 'Jamaica', 18.47, -77.92, 'America/Jamaica'],
  ['Port-au-Prince', 'Haiti', 18.59, -72.31, 'America/Port-au-Prince'], ['Santo Domingo', 'Dominican Republic', 18.49, -69.93, 'America/Santo_Domingo'],
  ['Port of Spain', 'Trinidad and Tobago', 10.66, -61.51, 'America/Port_of_Spain'], ['Bridgetown', 'Barbados', 13.1, -59.61, 'America/Barbados'],
  ['Nassau', 'Bahamas', 25.05, -77.36, 'America/Nassau'], ['Mexico City', 'Mexico', 19.43, -99.13, 'America/Mexico_City'],
  ['Guadalajara', 'Mexico', 20.66, -103.35, 'America/Mexico_City'], ['Monterrey', 'Mexico', 25.69, -100.32, 'America/Monterrey'],
  ['Tijuana', 'Mexico', 32.51, -117.04, 'America/Tijuana'], ['Guatemala City', 'Guatemala', 14.63, -90.51, 'America/Guatemala'],
  ['San José', 'Costa Rica', 9.93, -84.08, 'America/Costa_Rica'], ['Panama City', 'Panama', 8.98, -79.52, 'America/Panama'],
  ['Bogotá', 'Colombia', 4.71, -74.07, 'America/Bogota'], ['Cartagena', 'Colombia', 10.39, -75.51, 'America/Bogota'],
  ['Caracas', 'Venezuela', 10.48, -66.9, 'America/Caracas'], ['Lima', 'Peru', -12.05, -77.04, 'America/Lima'],
  ['Santiago', 'Chile', -33.45, -70.67, 'America/Santiago'], ['Buenos Aires', 'Argentina', -34.6, -58.38, 'America/Argentina/Buenos_Aires'],
  ['Salvador da Bahia', 'Brazil', -12.97, -38.5, 'America/Bahia'], ['Rio de Janeiro', 'Brazil', -22.91, -43.17, 'America/Sao_Paulo'],
  ['São Paulo', 'Brazil', -23.55, -46.63, 'America/Sao_Paulo'], ['Recife', 'Brazil', -8.05, -34.88, 'America/Recife'],
  // Europe
  ['London', 'England', 51.51, -0.13, 'Europe/London'], ['Manchester', 'England', 53.48, -2.24, 'Europe/London'],
  ['Birmingham', 'England', 52.49, -1.89, 'Europe/London'], ['Liverpool', 'England', 53.41, -2.98, 'Europe/London'],
  ['Bristol', 'England', 51.45, -2.59, 'Europe/London'], ['Glasgow', 'Scotland', 55.86, -4.25, 'Europe/London'],
  ['Edinburgh', 'Scotland', 55.95, -3.19, 'Europe/London'], ['Cardiff', 'Wales', 51.48, -3.18, 'Europe/London'],
  ['Belfast', 'Northern Ireland', 54.6, -5.93, 'Europe/London'], ['Dublin', 'Ireland', 53.35, -6.26, 'Europe/Dublin'],
  ['Paris', 'France', 48.86, 2.35, 'Europe/Paris'], ['Marseille', 'France', 43.3, 5.37, 'Europe/Paris'],
  ['Lyon', 'France', 45.76, 4.84, 'Europe/Paris'], ['Berlin', 'Germany', 52.52, 13.4, 'Europe/Berlin'],
  ['Hamburg', 'Germany', 53.55, 9.99, 'Europe/Berlin'], ['Munich', 'Germany', 48.14, 11.58, 'Europe/Berlin'],
  ['Frankfurt', 'Germany', 50.11, 8.68, 'Europe/Berlin'], ['Cologne', 'Germany', 50.94, 6.96, 'Europe/Berlin'],
  ['Amsterdam', 'Netherlands', 52.37, 4.9, 'Europe/Amsterdam'], ['Brussels', 'Belgium', 50.85, 4.35, 'Europe/Brussels'],
  ['Rome', 'Italy', 41.9, 12.5, 'Europe/Rome'], ['Milan', 'Italy', 45.46, 9.19, 'Europe/Rome'], ['Naples', 'Italy', 40.85, 14.27, 'Europe/Rome'],
  ['Madrid', 'Spain', 40.42, -3.7, 'Europe/Madrid'], ['Barcelona', 'Spain', 41.39, 2.17, 'Europe/Madrid'],
  ['Lisbon', 'Portugal', 38.72, -9.14, 'Europe/Lisbon'], ['Vienna', 'Austria', 48.21, 16.37, 'Europe/Vienna'],
  ['Zurich', 'Switzerland', 47.38, 8.54, 'Europe/Zurich'], ['Geneva', 'Switzerland', 46.2, 6.14, 'Europe/Zurich'],
  ['Stockholm', 'Sweden', 59.33, 18.07, 'Europe/Stockholm'], ['Oslo', 'Norway', 59.91, 10.75, 'Europe/Oslo'],
  ['Copenhagen', 'Denmark', 55.68, 12.57, 'Europe/Copenhagen'], ['Helsinki', 'Finland', 60.17, 24.94, 'Europe/Helsinki'],
  ['Reykjavík', 'Iceland', 64.15, -21.94, 'Atlantic/Reykjavik'], ['Warsaw', 'Poland', 52.23, 21.01, 'Europe/Warsaw'],
  ['Prague', 'Czechia', 50.08, 14.44, 'Europe/Prague'], ['Budapest', 'Hungary', 47.5, 19.04, 'Europe/Budapest'],
  ['Athens', 'Greece', 37.98, 23.73, 'Europe/Athens'], ['Thessaloniki', 'Greece', 40.64, 22.94, 'Europe/Athens'],
  ['Istanbul', 'Turkey', 41.01, 28.98, 'Europe/Istanbul'], ['Moscow', 'Russia', 55.76, 37.62, 'Europe/Moscow'],
  ['Kyiv', 'Ukraine', 50.45, 30.52, 'Europe/Kiev'], ['Bucharest', 'Romania', 44.43, 26.1, 'Europe/Bucharest'],
  // Africa
  ['Lagos', 'Nigeria', 6.52, 3.38, 'Africa/Lagos'], ['Ibadan', 'Nigeria', 7.38, 3.94, 'Africa/Lagos'],
  ['Abuja', 'Nigeria', 9.08, 7.4, 'Africa/Lagos'], ['Kano', 'Nigeria', 12.0, 8.52, 'Africa/Lagos'],
  ['Port Harcourt', 'Nigeria', 4.82, 7.03, 'Africa/Lagos'], ['Benin City', 'Nigeria', 6.34, 5.63, 'Africa/Lagos'],
  ['Ile-Ife', 'Nigeria', 7.47, 4.56, 'Africa/Lagos'], ['Osogbo', 'Nigeria', 7.77, 4.56, 'Africa/Lagos'],
  ['Abeokuta', 'Nigeria', 7.15, 3.35, 'Africa/Lagos'], ['Enugu', 'Nigeria', 6.44, 7.49, 'Africa/Lagos'],
  ['Accra', 'Ghana', 5.6, -0.19, 'Africa/Accra'], ['Kumasi', 'Ghana', 6.69, -1.62, 'Africa/Accra'],
  ['Cotonou', 'Benin', 6.37, 2.39, 'Africa/Porto-Novo'], ['Ouidah', 'Benin', 6.36, 2.09, 'Africa/Porto-Novo'],
  ['Lomé', 'Togo', 6.13, 1.22, 'Africa/Lome'], ['Dakar', 'Senegal', 14.72, -17.47, 'Africa/Dakar'],
  ['Abidjan', 'Côte d’Ivoire', 5.36, -4.01, 'Africa/Abidjan'], ['Freetown', 'Sierra Leone', 8.48, -13.23, 'Africa/Freetown'],
  ['Monrovia', 'Liberia', 6.3, -10.8, 'Africa/Monrovia'], ['Kinshasa', 'DR Congo', -4.44, 15.27, 'Africa/Kinshasa'],
  ['Luanda', 'Angola', -8.84, 13.23, 'Africa/Luanda'], ['Nairobi', 'Kenya', -1.29, 36.82, 'Africa/Nairobi'],
  ['Addis Ababa', 'Ethiopia', 9.03, 38.74, 'Africa/Addis_Ababa'], ['Kampala', 'Uganda', 0.35, 32.58, 'Africa/Kampala'],
  ['Dar es Salaam', 'Tanzania', -6.79, 39.21, 'Africa/Dar_es_Salaam'], ['Kigali', 'Rwanda', -1.95, 30.06, 'Africa/Kigali'],
  ['Johannesburg', 'South Africa', -26.2, 28.05, 'Africa/Johannesburg'], ['Cape Town', 'South Africa', -33.92, 18.42, 'Africa/Johannesburg'],
  ['Durban', 'South Africa', -29.86, 31.03, 'Africa/Johannesburg'], ['Harare', 'Zimbabwe', -17.83, 31.05, 'Africa/Harare'],
  ['Cairo', 'Egypt', 30.04, 31.24, 'Africa/Cairo'], ['Alexandria', 'Egypt', 31.2, 29.92, 'Africa/Cairo'],
  ['Luxor', 'Egypt', 25.69, 32.64, 'Africa/Cairo'], ['Casablanca', 'Morocco', 33.57, -7.59, 'Africa/Casablanca'],
  ['Marrakesh', 'Morocco', 31.63, -8.01, 'Africa/Casablanca'], ['Algiers', 'Algeria', 36.75, 3.06, 'Africa/Algiers'],
  ['Tunis', 'Tunisia', 36.81, 10.18, 'Africa/Tunis'], ['Khartoum', 'Sudan', 15.5, 32.56, 'Africa/Khartoum'],
  // The Middle East
  ['Dubai', 'United Arab Emirates', 25.2, 55.27, 'Asia/Dubai'], ['Riyadh', 'Saudi Arabia', 24.71, 46.68, 'Asia/Riyadh'],
  ['Jerusalem', 'Israel', 31.77, 35.21, 'Asia/Jerusalem'], ['Tel Aviv', 'Israel', 32.09, 34.78, 'Asia/Jerusalem'],
  ['Beirut', 'Lebanon', 33.89, 35.5, 'Asia/Beirut'], ['Amman', 'Jordan', 31.95, 35.93, 'Asia/Amman'],
  ['Baghdad', 'Iraq', 33.32, 44.37, 'Asia/Baghdad'], ['Tehran', 'Iran', 35.69, 51.39, 'Asia/Tehran'],
  // South Asia
  ['Delhi', 'India', 28.61, 77.21, IN], ['Mumbai', 'India', 19.08, 72.88, IN], ['Kolkata', 'India', 22.57, 88.36, IN],
  ['Chennai', 'India', 13.08, 80.27, IN], ['Bengaluru', 'India', 12.97, 77.59, IN], ['Hyderabad', 'India', 17.39, 78.49, IN],
  ['Ahmedabad', 'India', 23.02, 72.57, IN], ['Pune', 'India', 18.52, 73.86, IN], ['Jaipur', 'India', 26.91, 75.79, IN],
  ['Lucknow', 'India', 26.85, 80.95, IN], ['Varanasi', 'India', 25.32, 82.97, IN], ['Patna', 'India', 25.59, 85.14, IN],
  ['Bhopal', 'India', 23.26, 77.41, IN], ['Nagpur', 'India', 21.15, 79.09, IN], ['Ujjain', 'India', 23.18, 75.78, IN],
  ['Haridwar', 'India', 29.95, 78.16, IN], ['Rishikesh', 'India', 30.09, 78.27, IN], ['Amritsar', 'India', 31.63, 74.87, IN],
  ['Chandigarh', 'India', 30.73, 76.78, IN], ['Guwahati', 'India', 26.14, 91.74, IN], ['Puri', 'India', 19.81, 85.83, IN],
  ['Bhubaneswar', 'India', 20.3, 85.82, IN], ['Visakhapatnam', 'India', 17.69, 83.22, IN], ['Kochi', 'India', 9.93, 76.27, IN],
  ['Thiruvananthapuram', 'India', 8.52, 76.94, IN], ['Madurai', 'India', 9.93, 78.12, IN], ['Kumbakonam', 'India', 10.96, 79.38, IN],
  ['Mysuru', 'India', 12.3, 76.64, IN], ['Goa (Panaji)', 'India', 15.5, 73.83, IN], ['Surat', 'India', 21.17, 72.83, IN],
  ['Kathmandu', 'Nepal', 27.72, 85.32, 'Asia/Kathmandu'], ['Colombo', 'Sri Lanka', 6.93, 79.86, 'Asia/Colombo'],
  ['Dhaka', 'Bangladesh', 23.81, 90.41, 'Asia/Dhaka'], ['Karachi', 'Pakistan', 24.86, 67.0, 'Asia/Karachi'],
  ['Lahore', 'Pakistan', 31.55, 74.34, 'Asia/Karachi'], ['Islamabad', 'Pakistan', 33.68, 73.05, 'Asia/Karachi'],
  // East and Southeast Asia, Oceania
  ['Beijing', 'China', 39.9, 116.41, 'Asia/Shanghai'], ['Shanghai', 'China', 31.23, 121.47, 'Asia/Shanghai'],
  ['Guangzhou', 'China', 23.13, 113.26, 'Asia/Shanghai'], ['Hong Kong', 'China', 22.32, 114.17, 'Asia/Hong_Kong'],
  ['Taipei', 'Taiwan', 25.03, 121.57, 'Asia/Taipei'], ['Seoul', 'South Korea', 37.57, 126.98, 'Asia/Seoul'],
  ['Tokyo', 'Japan', 35.68, 139.69, 'Asia/Tokyo'], ['Osaka', 'Japan', 34.69, 135.5, 'Asia/Tokyo'],
  ['Manila', 'Philippines', 14.6, 120.98, 'Asia/Manila'], ['Singapore', 'Singapore', 1.35, 103.82, 'Asia/Singapore'],
  ['Kuala Lumpur', 'Malaysia', 3.14, 101.69, 'Asia/Kuala_Lumpur'], ['Bangkok', 'Thailand', 13.76, 100.5, 'Asia/Bangkok'],
  ['Ho Chi Minh City', 'Vietnam', 10.82, 106.63, 'Asia/Ho_Chi_Minh'], ['Hanoi', 'Vietnam', 21.03, 105.85, 'Asia/Ho_Chi_Minh'],
  ['Jakarta', 'Indonesia', -6.21, 106.85, 'Asia/Jakarta'], ['Denpasar (Bali)', 'Indonesia', -8.65, 115.22, 'Asia/Makassar'],
  ['Sydney', 'Australia', -33.87, 151.21, 'Australia/Sydney'], ['Melbourne', 'Australia', -37.81, 144.96, 'Australia/Melbourne'],
  ['Brisbane', 'Australia', -27.47, 153.03, 'Australia/Brisbane'], ['Perth', 'Australia', -31.95, 115.86, 'Australia/Perth'],
  ['Auckland', 'New Zealand', -36.85, 174.76, 'Pacific/Auckland'],
];

export const PLACES: Place[] = ROWS.map(([name, r, lat, lon, tz]) => ({ name, region: US[r] ?? r, lat, lon, tz }));

const fold = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[.’'()]/g, '')
    .replace(/\s+/g, ' ')
    .trim();

const ABBR = new Map(Object.entries(US).map(([k, v]) => [v, k]));
const keyOf = (p: Place) => fold(`${p.name} ${p.region} ${ABBR.get(p.region) ?? ''} ${ABBR.has(p.region) ? 'usa us united states' : ''}`);
const KEYS = PLACES.map((p) => ({ p, name: fold(p.name), key: keyOf(p) }));

export const placeLabel = (p: Pick<Place, 'name' | 'region'>) => `${p.name}, ${p.region}`;

/** Places whose name begins with what is typed, then those that contain it; words after a comma narrow by state or country. */
export function searchPlaces(query: string, limit = 8): Place[] {
  const [head, ...rest] = query.split(',');
  const q = fold(head);
  if (q.length < 2) return [];
  const within = rest.map(fold).filter(Boolean);
  const hits = KEYS.filter(({ name, key }) => (name.startsWith(q) || name.includes(q) || key.includes(q)) && within.every((w) => key.includes(w)));
  hits.sort((a, b) => Number(!a.name.startsWith(q)) - Number(!b.name.startsWith(q)) || a.name.localeCompare(b.name));
  return hits.slice(0, limit).map((h) => h.p);
}

export const findPlace = (label: string) => PLACES.find((p) => fold(placeLabel(p)) === fold(label));

// ─── Time zones ─────────────────────────────────────────────────────────────

/** The zones most people are born in, named as they say them. */
export const COMMON_ZONES: Array<[string, string]> = [
  ['America/New_York', 'US Eastern — New York, Atlanta, Detroit, Miami'],
  ['America/Chicago', 'US Central — Chicago, Kansas City, Houston, New Orleans'],
  ['America/Denver', 'US Mountain — Denver, Salt Lake City, El Paso'],
  ['America/Phoenix', 'Arizona — Phoenix (no daylight saving)'],
  ['America/Los_Angeles', 'US Pacific — Los Angeles, Oakland, Seattle'],
  ['America/Anchorage', 'Alaska'],
  ['Pacific/Honolulu', 'Hawaii'],
  ['America/Puerto_Rico', 'Atlantic — Puerto Rico'],
  ['America/Toronto', 'Canada Eastern — Toronto, Montreal'],
  ['America/Mexico_City', 'Mexico Central'],
  ['America/Jamaica', 'Jamaica'],
  ['America/Havana', 'Cuba'],
  ['America/Sao_Paulo', 'Brazil — São Paulo, Rio'],
  ['Europe/London', 'United Kingdom'],
  ['Europe/Paris', 'Central Europe — Paris, Berlin, Rome, Madrid'],
  ['Africa/Lagos', 'West Africa — Nigeria, Benin'],
  ['Africa/Accra', 'Ghana'],
  ['Africa/Nairobi', 'East Africa — Kenya, Ethiopia'],
  ['Africa/Johannesburg', 'South Africa'],
  ['Asia/Kolkata', 'India'],
  ['Asia/Kathmandu', 'Nepal'],
  ['Asia/Shanghai', 'China'],
  ['Asia/Tokyo', 'Japan'],
  ['Australia/Sydney', 'Australia Eastern'],
];

export const zoneLabel = (tz: string) => COMMON_ZONES.find(([z]) => z === tz)?.[1] ?? tz.replace(/_/g, ' ');

// ─── Coordinates written any way ────────────────────────────────────────────

const PART = /(\d+(?:\.\d+)?)\s*(?:°|º)?\s*(?:(\d+(?:\.\d+)?)\s*(?:'|′|’)\s*)?(?:(\d+(?:\.\d+)?)\s*(?:"|″|”|'')\s*)?([NSEW])\b/gi;

/**
 * Reads a latitude and longitude written as decimals ("39.0997, -94.5786") or
 * in degrees, minutes and seconds with compass letters ("39°05′59″N
 * 94°34′42″W", as Wikipedia gives them). Returns undefined if it can't.
 */
export function parseCoordinates(text: string): { lat: number; lon: number } | undefined {
  const s = text.trim();
  const parts = [...s.matchAll(PART)];
  if (parts.length === 2) {
    let lat: number | undefined;
    let lon: number | undefined;
    for (const m of parts) {
      const v = Number(m[1]) + Number(m[2] ?? 0) / 60 + Number(m[3] ?? 0) / 3600;
      const h = m[4].toUpperCase();
      if (h === 'N' || h === 'S') lat = h === 'S' ? -v : v;
      else lon = h === 'W' ? -v : v;
    }
    if (lat !== undefined && lon !== undefined && Math.abs(lat) <= 90 && Math.abs(lon) <= 180) return { lat, lon };
    return undefined;
  }
  const nums = s.match(/[-+−]?\d+(?:\.\d+)?/g);
  if (nums && nums.length === 2 && /^[\s\d.,;+\-−°]*$/.test(s)) {
    const [lat, lon] = nums.map((n) => Number(n.replace('−', '-')));
    if (Math.abs(lat) <= 90 && Math.abs(lon) <= 180) return { lat, lon };
  }
  return undefined;
}

/** One angle, written as a decimal or in degrees, minutes and seconds with a compass letter. */
export function parseAngle(text: string): number | undefined {
  const s = text.trim().replace('−', '-');
  if (/^[-+]?\d+(?:\.\d+)?$/.test(s)) return Number(s);
  const m = [...s.matchAll(PART)];
  if (m.length !== 1) return undefined;
  const v = Number(m[0][1]) + Number(m[0][2] ?? 0) / 60 + Number(m[0][3] ?? 0) / 3600;
  return /[SW]/i.test(m[0][4]) ? -v : v;
}

/** What is wrong with a typed latitude or longitude, in plain words; nothing when it is fine or empty. */
export function coordinateProblem(kind: 'lat' | 'lon', text: string): string | undefined {
  if (!text.trim()) return undefined;
  const v = parseAngle(text);
  if (v === undefined) {
    return kind === 'lat' ? 'Not a latitude — write it like 32.72 or 32°43′N.' : 'Not a longitude — write it like -117.16 or 117°10′W.';
  }
  if (kind === 'lat') {
    if (Math.abs(v) > 90) return `No place has latitude ${text.trim()}: latitudes run from 90 (the North Pole) to −90 (the South Pole).`;
    if (Math.abs(v) > 66) return 'Births beyond 66°, inside the Arctic or Antarctic circle, can’t be cast: the rising sign is ill-defined there.';
    return undefined;
  }
  if (Math.abs(v) > 180) {
    return `No place has longitude ${text.trim()}: longitudes run from −180 (west) to 180 (east). The Americas lie between about −35 and −170.`;
  }
  return undefined;
}


/** What is wrong with a date of birth (YYYY-MM-DD, as a date box gives it), in plain words; nothing when it is fine. */
export function dateProblem(text: string): string | undefined {
  if (!text) return undefined;
  const m = text.match(/^(\d+)-(\d{2})-(\d{2})$/);
  if (!m) return 'That isn’t a date — pick the day from the calendar in the box.';
  const [year, month, day] = [Number(m[1]), Number(m[2]), Number(m[3])];
  if (m[1].length !== 4) return `The year reads ${m[1]} — a year has four digits. Click the year in the box and type it again.`;
  if (year < 1800 || year > 2100) return `The year reads ${year}: charts are cast here for births between 1800 and 2100.`;
  const d = new Date(Date.UTC(year, month - 1, day));
  if (d.getUTCMonth() !== month - 1 || d.getUTCDate() !== day) return 'That day doesn’t exist in the calendar — check the month and day.';
  return undefined;
}

// ─── Searching the world ────────────────────────────────────────────────────

/**
 * Looks a place up in Open-Meteo's free place-name service, which gives its
 * coordinates and time zone. Only the typed name is sent.
 */
export async function geocode(query: string): Promise<Place[]> {
  const [head, ...rest] = query.split(',');
  const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(head.trim())}&count=10&language=en&format=json`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`The place search answered ${res.status}`);
  const data = (await res.json()) as {
    results?: Array<{ name: string; latitude: number; longitude: number; timezone?: string; admin1?: string; country?: string }>;
  };
  const within = rest.map(fold).filter(Boolean);
  const places = (data.results ?? [])
    .filter((r) => r.timezone)
    .map((r) => ({
      name: r.name,
      region: [r.admin1, r.country].filter(Boolean).join(', '),
      lat: Math.round(r.latitude * 100) / 100,
      lon: Math.round(r.longitude * 100) / 100,
      tz: r.timezone!,
    }));
  // Words after a comma ("Kansas City, Missouri") put the matching places first.
  const score = (p: Place) => within.filter((w) => fold(p.region).includes(w) || (ABBR.get(p.region.split(',')[0]) ?? '').toLowerCase() === w).length;
  return places.sort((a, b) => score(b) - score(a));
}
