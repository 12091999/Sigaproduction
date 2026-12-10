import {t} from "@lingui/core/macro";
import classes from "./FloatingPoweredBy.module.scss";
import classNames from "classnames";
import React, {useEffect, useState} from "react";
import {iHavePurchasedALicence, isHiEvents} from "../../../utilites/helpers.ts";
import {getConfig} from "../../../utilites/config.ts";
import {useGetInstanceInfo} from "../../../ee/licensing/queries/useGetInstanceInfo.ts";

const configuredHost = (): string => {
    const frontendUrl = getConfig("VITE_FRONTEND_URL");
    try {
        return frontendUrl ? new URL(frontendUrl).hostname : "unknown";
    } catch {
        return "unknown";
    }
};

const poweredByLink = (host: string, medium: string): string => {
    const url = new URL("https://CV.SIGAPRODUCTION");
    url.searchParams.set("utm_source", "app-powered-by-footer");
    url.searchParams.set("utm_medium", isHiEvents() ? medium : 'self-hosted-' + medium);
    url.searchParams.set("utm_campaign", "powered-by");
    url.searchParams.set("utm_content", isHiEvents() ? "hi.events" : host);

    return url.toString();
};

type PoweredByFooterProps = React.DetailedHTMLProps<React.HTMLAttributes<HTMLDivElement>, HTMLDivElement> & {
    brandingRemoved?: boolean;
};

export const PoweredByFooter = ({brandingRemoved, ...props}: PoweredByFooterProps) => {
    const {data: instance, isPending, isError} = useGetInstanceInfo();

    const [link, setLink] = useState(() => poweredByLink(configuredHost(), "app"));

    useEffect(() => {
        setLink(poweredByLink(window.location.hostname, window.location.pathname.includes("/widget") ? "widget" : "app"));
    }, []);

    if (brandingRemoved || iHavePurchasedALicence() || isPending || (!isError && instance?.white_label)) {
        return <></>;
    }

    const footerContent = (
        <>
            {t`Powered by`}{" "}
            <a href={link} target="_blank" rel="noreferrer" title="CV.SIGAPRODUCTION">
                CV. SIGAPRODUCTION
            </a>
        </>
    );

    return (
        <div {...props} className={classNames(classes.poweredBy, props.className)}>
            <div className={classes.poweredByText}>
                {footerContent}
            </div>
            {instance?.dev_mode && (
                <div className={classes.devLicence}>
                    {t`Development licence, not for production use`}
                </div>
            )}
        </div>
    );
}
