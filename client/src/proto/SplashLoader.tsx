import { t as tr } from './i18n'
import { useTheme } from './theme'
import { LOCKUP_DARK_PATH, LOCKUP_PATH, Mark } from './ui'

export function SplashLoader({ fading }: { fading: boolean }) {
  const dark = useTheme() === 'dark'

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={tr('Loading')}
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center overflow-hidden ${
        dark ? 'bg-[#07162A]' : 'bg-[#E7EEF7]'
      } ${fading ? 'pointer-events-none opacity-0 transition-opacity duration-300' : 'opacity-100'}`}
    >
      {/* Subtle oversized background symbol watermark */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute -bottom-[95px] -right-[55px] select-none sm:-bottom-[130px] sm:-right-[40px] ${
          dark ? 'opacity-[0.07]' : 'opacity-[0.09]'
        }`}
      >
        <div className="h-[430px] w-[430px] sm:h-[600px] sm:w-[600px] [&>svg]:h-full [&>svg]:w-full">
          <Mark size={600} inverse={dark} />
        </div>
      </div>

      {/* Centered Logo Lockup & Progress Indicator */}
      <div className="relative z-10 flex flex-col items-center px-6">
        <img
          src={dark ? LOCKUP_DARK_PATH : LOCKUP_PATH}
          alt="afyahakiki"
          className="h-[88px] w-auto select-none sm:h-[112px] md:h-[124px]"
        />

        <div className="mt-7 flex flex-col items-center gap-3">
          <span
            className={`text-[14.5px] font-semibold tracking-[0.3px] sm:text-[15.5px] ${
              dark ? 'text-[#9EB2C5]' : 'text-[#556D84]'
            }`}
          >
            {tr('Loading')}
          </span>
          <div
            className={`h-[4.5px] w-[176px] overflow-hidden rounded-full sm:w-[204px] ${
              dark ? 'bg-white/15' : 'bg-[#CBD9EA]'
            }`}
          >
            <div
              className={`afh-loader-bar h-full rounded-full ${
                dark ? 'bg-[#5EB6FA]' : 'bg-[#1D84DB]'
              }`}
            />
          </div>
        </div>
      </div>
    </div>
  )
}
