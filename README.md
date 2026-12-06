# Italia a strati — Italy in Layers

Live: https://agapitosantangelo.github.io/layers/

Italy as 303,000 columns of 1 km², one per cell of the Eurostat 2021 census grid, in seven layers:
shape (elevation and land cover), people, mapped places, buildings, night light, air (PM2.5) and the
land where nobody lives. Each layer has a concentration slider ("half of the residents live on 1.9% of
the land") and a summary strip that doubles as navigation. Search any of the 7,904 municipalities (census
2021 boundaries) for its official figures, or tap a column for the cell's values. Italian, English, Spanish.
Links keep the layer and the municipality: `?s=luce&c=Campobasso&lang=en`.

Zero-dependency WebGL2 page (ES modules). This repository holds the code only: the data the map
draws are kept in a private repository and joined to the code by the publishing workflow
(`.github/workflows/pubblica.yml`). The build pipeline is not published.

Sources and licences (full citations in the "Data and method" window): Eurostat GISCO census grid 2021
(© European Union); Copernicus DEM GLO-90 (© DLR e.V. 2010–2014 and © Airbus Defence and Space GmbH
2014–2018, provided under COPERNICUS by the EU and ESA); ESA WorldCover 2021 v200 (CC BY 4.0); JRC
GHS-BUILT-V R2023A (CC BY 4.0); NASA Black Marble VNP46A4; NASA SEDAC global PM2.5 V5.GL.04 (CC BY 4.0);
Overture Maps Places (CDLA-Permissive-2.0, Apache-2.0, CC0); ISTAT boundaries and residents (CC BY 4.0).
Code: MIT.
