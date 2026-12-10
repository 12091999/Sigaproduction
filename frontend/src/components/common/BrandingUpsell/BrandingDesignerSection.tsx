import {useState} from "react";
import {Anchor, Switch} from "@mantine/core";
import {t} from "@lingui/core/macro";
import {IconEyeOff} from "@tabler/icons-react";
import {NavLink, useLocation} from "react-router";
import {DesignerSection} from "../DesignerShell";
import {useBrandingSubscription} from "../../../hooks/useBrandingSubscription.ts";
import {BrandingUpgradeModal} from "./BrandingUpgradeModal.tsx";

export const BrandingDesignerSection = () => {
    const location = useLocation();
    const {isAvailable, isActive, canManageBilling} = useBrandingSubscription();
    const [modalOpen, setModalOpen] = useState(false);

    if (!isAvailable) {
        return null;
    }

    const description = isActive ? (
        <>
            {t`Included in your plan. platform attribution is hidden on your event pages, widgets, tickets and emails.`}
            {canManageBilling && (
                <>
                    {' '}
                    <Anchor component={NavLink} to="/settings/billing" state={{returnTo: location.pathname}} size="xs">
                        {t`Manage billing`}
                    </Anchor>
                </>
            )}
        </>
    ) : t`Customize the platform attribution from your pages, widgets, tickets and emails, and show your own logo instead.`;

    return (
        <DesignerSection icon={<IconEyeOff/>} title={t`Branding`}>
            <Switch
                label={t`Hide platform attribution`}
                description={description}
                checked={isActive}
                disabled={isActive}
                aria-haspopup={isActive ? undefined : 'dialog'}
                onChange={() => setModalOpen(true)}
            />
            <BrandingUpgradeModal opened={modalOpen} onClose={() => setModalOpen(false)}/>
        </DesignerSection>
    );
};
