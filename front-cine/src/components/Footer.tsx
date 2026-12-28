import { Link } from "react-router-dom";
// src/components/Footer.tsx

export const Footer = () => {
  const assetBaseUrl = import.meta.env.BASE_URL;

  return (
    <>
      <footer className="bg-black w-full text-center text-white px-4 py-8 md:px-12 md:py-12">
        <div className="max-w-7xl mx-auto flex flex-col items-center justify-between gap-8 px-4 md:flex-row md:px-6">
          <div className="w-24 h-24 items-center md:w-36 md:h-36">
            <img width={1671} height={941} loading="lazy" src={`${assetBaseUrl}Refined TVCozri Logo on Black-1.png`} alt="TVCozri" />
          </div>

          {/* Col 1 */}
          <div className="mb-4 md:mb-0">
            <ul className="space-y-3 text-white text-lg sm:text-xl md:text-2xl">
              <li>
                <Link to="/contact">Contact</Link>
              </li>
              <li>
                <span>
                  Conditions générales <br /> de vente
                </span>
              </li>
            </ul>
          </div>

          {/* Col 2 */}
          <div className="mb-4 md:mb-0">
            <ul className="space-y-3 text-white text-lg sm:text-xl md:text-2xl">
              <li>
                <span>
                  Mentions légales
                </span>
              </li>
              <li>
                <span>
                  Crédits
                </span>
              </li>
              <li>
                <span>
                  Conditions d’utilisation
                </span>
              </li>
            </ul>
          </div>

          {/* Réseaux sociaux */}
          <div className="flex space-x-4">
            {/* ... tes icônes Facebook / Instagram ... */}
          </div>
        </div>
      </footer>

      
    </>
  );
};
