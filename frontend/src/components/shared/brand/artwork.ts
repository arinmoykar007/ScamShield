import horizontalLight from '../../../assets/logos/horizontal-light.svg';
import horizontalDark from '../../../assets/logos/horizontal-dark.svg';
import stacked from '../../../assets/logos/stacked.svg';
import icon from '../../../assets/logos/icon.svg';
import monochromeNavy from '../../../assets/logos/monochrome-navy.svg';
import monochromeWhite from '../../../assets/logos/monochrome-white.svg';
import withTagline from '../../../assets/logos/with-tagline.svg';
import symbol from '../../../assets/logos/symbol.svg';
import ScamProtection from '../../../assets/illustrations/ScamProtection.svg';
import MessageScan from '../../../assets/illustrations/MessageScan.svg';
import URLAnalysis from '../../../assets/illustrations/URLAnalysis.svg';
import ScreenshotScan from '../../../assets/illustrations/ScreenshotScan.svg';
import HighRisk from '../../../assets/illustrations/HighRisk.svg';
import LowObservedRisk from '../../../assets/illustrations/LowObservedRisk.svg';
import Education from '../../../assets/illustrations/Education.svg';
import Community from '../../../assets/illustrations/Community.svg';
import EmptyHistory from '../../../assets/illustrations/EmptyHistory.svg';
import NoResults from '../../../assets/illustrations/NoResults.svg';
import ServiceUnavailable from '../../../assets/illustrations/ServiceUnavailable.svg';
import ReportSuccess from '../../../assets/illustrations/ReportSuccess.svg';

export const logos = {
  'horizontal-light': horizontalLight,
  'horizontal-dark': horizontalDark,
  stacked,
  icon,
  'monochrome-navy': monochromeNavy,
  'monochrome-white': monochromeWhite,
  'with-tagline': withTagline,
  symbol,
} as const;

export const illustrations = {
  ScamProtection,
  MessageScan,
  URLAnalysis,
  ScreenshotScan,
  HighRisk,
  LowObservedRisk,
  Education,
  Community,
  EmptyHistory,
  NoResults,
  ServiceUnavailable,
  ReportSuccess,
} as const;
