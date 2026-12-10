import {ReactNode, useCallback, useRef} from "react";
import classNames from "classnames";
import classes from "./Auth.module.scss";
import {t} from "@lingui/core/macro";
import {PoweredByFooter} from "../../common/PoweredByFooter";
import {LanguageSwitcher} from "../../common/LanguageSwitcher";
import {getConfig} from "../../../utilites/config.ts";
import {isHiEvents} from "../../../utilites/helpers.ts";
import {showInfo} from "../../../utilites/notifications.tsx";

const getTickerFeatures = () => [
    t`Recurring events`,
    t`Instant Stripe payouts`,
    t`Custom branding`,
    t`QR code check-in`,
    t`Waitlist`,
    t`Promo codes`,
    t`Real-time analytics`,
    t`Email & scheduled messages`,
    t`Embeddable widget`,
    t`Affiliate program`,
    t`Team collaboration`,
    t`Custom questions`,
    t`Webhook integrations`,
    t`Full data ownership`,
    t`Multiple ticket types`,
    t`Capacity management`,
];

const FeaturePanel = () => {
    const tickerFeatures = getTickerFeatures();
    const tickerLoop = [...tickerFeatures, ...tickerFeatures];

    return (
        <div className={classes.rightPanel}>
            <div className={classes.noise}/>
            <div className={classes.rings}/>

            <div className={classes.panelInner}>
                <h1 className={classes.heroTitle}>
                    <span className={classes.heroBold}>Studio III</span>
                    <span className={classes.heroLight}>Banyuwangi</span>
                </h1>

                <div className={classes.brandScene} aria-hidden="true">
                    <div className={classes.brandGlow}/>
                    <div className={classes.equalizer}>
                        {Array.from({length: 40}, (_, i) => i).map((bar) => <span key={bar} />)}
                    </div>
                    <div className={classes.divisionGrid}>
                        <span>STUDIO 3 MUSIC</span><span>SIGA PRO</span><span>SIGA MERCH</span>
                    </div>
                </div>
            </div>

            <div className={classes.ticker} aria-hidden="true">
                <div className={classes.tickerTrack}>
                    {tickerLoop.map((item, i) => (
                        <span key={i} className={classes.tickerItem}>
                            {item}
                            <span className={classes.tickerDot}/>
                        </span>
                    ))}
                </div>
            </div>
        </div>
    );
};

interface AuthShellProps {
    children: ReactNode;
    isStatic?: boolean;
}

export const AuthShell = ({children, isStatic = false}: AuthShellProps) => {
    const clickCountRef = useRef(0);
    const clickTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

    const handleLogoClick = useCallback(() => {
        clickCountRef.current += 1;
        clearTimeout(clickTimerRef.current);
        clickTimerRef.current = setTimeout(() => { clickCountRef.current = 0; }, 2000);

        if (clickCountRef.current >= 5) {
            clickCountRef.current = 0;
            showInfo(`CV.SIGAPRODUCTION Â· v${__APP_VERSION__}`);
        }
    }, []);

    return (
        <div className={classNames(classes.authLayout, {[classes.static]: isStatic})}>
            <div className={classes.splitLayout}>
                <div className={classes.leftPanel}>
                    <main className={classes.container}>
                        <div className={classes.logo} onClick={handleLogoClick} style={{cursor: 'pointer'}}>
                            <img
                                src={getConfig("VITE_APP_LOGO_LIGHT", "/logos/cv-sigaproduction-horizontal-light.svg")} style={{ height: "46px", width: "auto", maxWidth: "240px", objectFit: "contain", display: "block" }}
                                alt={t`${getConfig("VITE_APP_NAME", "CV.SIGAPRODUCTION")} logo`}
                            />
                        </div>
                        <div className={classes.formArea}>
                            <div className={classes.wrapper}>
                                {children}
                            </div>
                        </div>
                        <div className={classes.panelFooter}>
                            {/*
                             * (c) Hi.Events Ltd 2024-present
                             *
                             * Hi.Events is licensed under the GNU Affero General Public License (AGPL) version 3.
                             * The full licence text is in the LICENCE file in the repository root.
                             *
                             * Under Section 7(b) of the AGPL, the "Powered by Hi.Events" notice must stay on all web pages
                             * and emails. If you modify Hi.Events you may rephrase it, for example "Powered by [Your Company]
                             * based on Hi.Events", but it must still link to https://hi.events.
                             *
                             * The notice must stay clearly visible and legible. Do not hide or obscure it, for example by
                             * shrinking its font size, lowering its contrast, matching its colour to the background, covering
                             * it or moving it off-screen.
                             *
                             * To remove the notice you need a commercial licence: https://hi.events/licensing
                             * With a licence, hide it through your licence key or configuration rather than by editing this code.
                             *
                             * Commercial licences help keep Hi.Events free and open source. To keep that fair for everyone who
                             * pays, we may work with a third-party compliance partner to find installations that remove or
                             * obscure this notice without a licence. If you hear from us or them, it will start as a friendly
                             * conversation, and you'll have 30 days to get a licence or restore the notice.
                             */}
                            {!isHiEvents() && <PoweredByFooter />}
                            {!isStatic && (
                                <div className={classes.languageSwitcher}>
                                    <LanguageSwitcher />
                                </div>
                            )}
                        </div>
                    </main>
                </div>

                <FeaturePanel />
            </div>
        </div>
    );
};

