import {useMemo, useState, type ReactNode} from "react";
import {
    ActionIcon, Badge, Button, Card, Divider, FileInput, Group, Image, NumberInput,
    SimpleGrid, Skeleton, Stack, Switch, Text, TextInput, Textarea, Title,
} from "@mantine/core";
import {useDisclosure} from "@mantine/hooks";
import {IconBook, IconBrandWhatsapp, IconCalendarEvent, IconEdit, IconMusic, IconPlus, IconShirt, IconTrash} from "@tabler/icons-react";
import {useParams} from "react-router";
import {t} from "@lingui/macro";
import {PageBody} from "../../../common/PageBody";
import {PageTitle} from "../../../common/PageTitle";
import {Modal as AppModal, ModalFooter} from "../../../common/Modal";
import {WriteAccess} from "../../../common/WriteAccess";
import {useAccess} from "../../../../hooks/useAccess.ts";
import {showError, showSuccess} from "../../../../utilites/notifications.tsx";
import {ServiceCatalogCategory, ServiceCatalogItem, ServiceCatalogPayload} from "../../../../api/service-catalog.client.ts";
import {useGetOrganizerServiceCatalog} from "../../../../queries/useGetOrganizerServiceCatalog.ts";
import {useSaveOrganizerServiceCatalogItem} from "../../../../mutations/useSaveOrganizerServiceCatalogItem.ts";
import {useDeleteOrganizerServiceCatalogItem} from "../../../../mutations/useDeleteOrganizerServiceCatalogItem.ts";

type MetadataField = {key: string; label: string};
type ServicePageConfig = {
    title: string;
    subtitle: string;
    intro: string;
    catalogHeading: string;
    metadataHeading: string;
    itemLabel: string;
    addLabel: string;
    nameLabel: string;
    categoryLabel: string;
    descriptionLabel: string;
    detailsLabel: string;
    switchLabel: string;
    availableLabel: string;
    unavailableLabel: string;
    headerAction: string;
    detailAction: string;
    hasPrice: boolean;
    metadataFields: MetadataField[];
    icon: ReactNode;
    whatsappText: string;
};

const configs = {
    "studio-music": {
        title: t`Studio Music`, subtitle: t`Studio rental • Rehearsal • Music team • Artist management`,
        intro: t`Manage rehearsal rooms, hourly studio rental, music equipment, rehearsal support, and artist management.`,
        catalogHeading: t`Music studios and services`, metadataHeading: t`Studio facilities and schedule`,
        itemLabel: t`Music service`, addLabel: t`Add music service`, nameLabel: t`Studio or service name`, categoryLabel: t`Music category`,
        descriptionLabel: t`Studio or service summary`, detailsLabel: t`Studio and service details`,
        switchLabel: t`Available to order`, availableLabel: t`Available`, unavailableLabel: t`Unavailable`,
        headerAction: t`Discuss a music service`, detailAction: t`Ask about this music service`, hasPrice: true,
        metadataFields: [
            {key: "service_type", label: t`Music service type`}, {key: "duration", label: t`Session duration`},
            {key: "capacity", label: t`Room capacity`}, {key: "equipment", label: t`Instruments and equipment`},
        ],
        icon: <IconMusic size={26}/>, whatsappText: "Halo CV. SIGAPRODUCTION, saya ingin bertanya tentang layanan Studio Music.",
    },
    "sigapro-eo": {
        title: t`Sigapro EO`, subtitle: t`Event planning • Event property • Brand activation • Production`,
        intro: t`Manage event organizer services, event property, selling and sampling, branding, production, and on-site activation.`,
        catalogHeading: t`Event organizer and production services`, metadataHeading: t`Event scope and deliverables`,
        itemLabel: t`EO service`, addLabel: t`Add EO service`, nameLabel: t`Event service name`, categoryLabel: t`Event service category`,
        descriptionLabel: t`Event service summary`, detailsLabel: t`Event production scope`,
        switchLabel: t`Available to order`, availableLabel: t`Available`, unavailableLabel: t`Unavailable`,
        headerAction: t`Discuss an event`, detailAction: t`Ask about this EO service`, hasPrice: true,
        metadataFields: [
            {key: "service_type", label: t`Event service type`}, {key: "event_scale", label: t`Event scale`},
            {key: "deliverables", label: t`Production scope and deliverables`},
        ],
        icon: <IconCalendarEvent size={26}/>, whatsappText: "Halo CV. SIGAPRODUCTION, saya ingin konsultasi kebutuhan event bersama Sigapro EO.",
    },
    sigamerch: {
        title: t`Sigamerch`, subtitle: t`Apparel • Music merchandise • Custom bundles`,
        intro: t`Manage merchandise products such as custom T-shirts, hoodies, drum sticks, and bundles with product specifications.`,
        catalogHeading: t`Merchandise products`, metadataHeading: t`Product specifications`,
        itemLabel: t`Merchandise product`, addLabel: t`Add merchandise product`, nameLabel: t`Product name`, categoryLabel: t`Product category`,
        descriptionLabel: t`Product description`, detailsLabel: t`Product specifications`,
        switchLabel: t`Available to order`, availableLabel: t`In stock or orderable`, unavailableLabel: t`Unavailable`,
        headerAction: t`Ask about merchandise`, detailAction: t`Ask about this product`, hasPrice: true,
        metadataFields: [
            {key: "material", label: t`Material`}, {key: "sizes", label: t`Available sizes`},
            {key: "colors", label: t`Colors and branding`}, {key: "minimum_order", label: t`Minimum order`},
        ],
        icon: <IconShirt size={26}/>, whatsappText: "Halo CV. SIGAPRODUCTION, saya ingin bertanya tentang produk Sigamerch.",
    },
    "area-tiga": {
        title: t`Area Tiga`, subtitle: t`Music encyclopedia • Articles • Artists • Genres • References`,
        intro: t`Publish music articles, artist profiles, genre guides, music history, terminology, and sourced references.`,
        catalogHeading: t`Music encyclopedia`, metadataHeading: t`Editorial information`,
        itemLabel: t`Article or reference`, addLabel: t`Add article or reference`, nameLabel: t`Article title`, categoryLabel: t`Music topic`,
        descriptionLabel: t`Article summary`, detailsLabel: t`Article content`,
        switchLabel: t`Published`, availableLabel: t`Published`, unavailableLabel: t`Draft`,
        headerAction: t`Contact the editorial team`, detailAction: t`Ask about this article`, hasPrice: false,
        metadataFields: [
            {key: "content_type", label: t`Content type`}, {key: "author", label: t`Author or source`},
            {key: "genre", label: t`Genre or topic`}, {key: "references", label: t`Sources and references`},
        ],
        icon: <IconBook size={26}/>, whatsappText: "Halo CV. SIGAPRODUCTION, saya ingin bertanya tentang Area Tiga.",
    },
} satisfies Record<ServiceCatalogCategory, ServicePageConfig>;

type ServiceForm = Omit<ServiceCatalogPayload, "image"> & {image: File | null; metadata: Record<string, string | number | null>};
const blankForm = (category: ServiceCatalogCategory): ServiceForm => ({
    name: "", category: "", description: "", price: 0, unit: "paket", available: true, details: "", image: null,
    metadata: Object.fromEntries(configs[category].metadataFields.map(field => [field.key, ""])),
});
const formatPrice = (price: number) => price > 0 ? `Rp${price.toLocaleString("id-ID")}` : t`Konsultasi`;

export default function ServiceCategory() {
    const {organizerId, serviceCategory} = useParams();
    const slug = (serviceCategory ?? "studio-music") as ServiceCatalogCategory;
    const config = configs[slug];
    const {isReadOnly} = useAccess();
    const {data, isLoading, isError} = useGetOrganizerServiceCatalog(organizerId, slug);
    const saveMutation = useSaveOrganizerServiceCatalogItem();
    const deleteMutation = useDeleteOrganizerServiceCatalogItem();
    const items = data?.data ?? [];
    const [selected, setSelected] = useState<ServiceCatalogItem | null>(null);
    const [editing, setEditing] = useState<ServiceCatalogItem | null>(null);
    const [opened, modal] = useDisclosure(false);
    const [detailOpened, detailModal] = useDisclosure(false);
    const [form, setForm] = useState<ServiceForm>(() => blankForm(slug));
    const whatsappUrl = useMemo(() => `https://wa.me/?text=${encodeURIComponent(config?.whatsappText ?? "")}`, [config?.whatsappText]);

    if (!config) return <PageBody><PageTitle>{t`Service category not found`}</PageTitle></PageBody>;

    const openCreate = () => {setEditing(null); setForm(blankForm(slug)); modal.open();};
    const openEdit = (item: ServiceCatalogItem) => {
        setEditing(item);
        setForm({
            name: item.name, category: item.category ?? "", description: item.description ?? "", price: item.price,
            unit: item.unit, available: item.available, details: item.details ?? "", image: null,
            metadata: Object.fromEntries(config.metadataFields.map(field => [field.key, item.metadata?.[field.key] ?? ""])),
        });
        modal.open();
    };
    const saveItem = async () => {
        if (!organizerId || !form.name.trim()) return;
        try {
            await saveMutation.mutateAsync({organizerId, category: slug, itemId: editing?.id, payload: form});
            showSuccess(t`Catalog saved successfully`);
            modal.close();
        } catch {
            showError(t`Could not save the catalog item`);
        }
    };
    const removeItem = async (item: ServiceCatalogItem) => {
        if (!organizerId || !item.id) return;
        try {
            await deleteMutation.mutateAsync({organizerId, category: slug, itemId: item.id});
            showSuccess(t`Catalog item deleted`);
        } catch {
            showError(t`Could not delete the catalog item`);
        }
    };

    return <PageBody>
        <Stack gap="lg">
            <Group justify="space-between" align="flex-start">
                <Group align="flex-start" wrap="nowrap">
                    <Card withBorder radius="md" p="sm"><div>{config.icon}</div></Card>
                    <Stack gap={4}>
                        <Text size="xs" fw={700} c="dimmed" tt="uppercase" lts={1.2}>{t`CV.SIGAPRODUCTION / SERVICES`}</Text>
                        <PageTitle subheading={config.subtitle}>{config.title}</PageTitle>
                    </Stack>
                </Group>
                <Button component="a" href={whatsappUrl} target="_blank" rel="noreferrer" leftSection={<IconBrandWhatsapp size={17}/>} color="green">{config.headerAction}</Button>
            </Group>
            <Card withBorder radius="md" p="lg">
                <Text fw={700} mb={4}>{config.catalogHeading}</Text>
                <Text>{config.intro}</Text>
                <Divider my="md"/>
                <Group justify="space-between">
                    <Group gap="xs">
                        <Badge variant="light" color="blue">{items.length} {t`catalog items`}</Badge>
                        <Badge variant="light" color="teal">{items.filter(item => item.available).length} {t`available`}</Badge>
                        <Badge variant="light" color="gray">{items.filter(item => !item.available).length} {t`unavailable`}</Badge>
                    </Group>
                    {!isReadOnly && <Button leftSection={<IconPlus size={16}/>} onClick={openCreate}>{config.addLabel}</Button>}
                </Group>
            </Card>
            {isLoading && <SimpleGrid cols={{base: 1, sm: 2}}>{[1, 2, 3, 4].map(item => <Skeleton key={item} height={320} radius="md"/>)}</SimpleGrid>}
            {isError && <Text c="red">{t`Could not load this catalog. Please try again.`}</Text>}
            {!isLoading && !isError && items.length === 0 && <Text c="dimmed">{t`No catalog items yet.`}</Text>}
            <SimpleGrid cols={{base: 1, sm: 2, lg: 2}}>
                {items.map(item => <Card key={item.id} withBorder radius="md" p={0}>
                    {item.image_url && <Image src={item.image_url} alt={item.name} h={210} fit="cover"/>}
                    <Stack gap="sm" p="lg">
                        <Group justify="space-between" align="flex-start"><Badge variant="light">{item.category || config.itemLabel}</Badge><Badge color={item.available ? "green" : "red"}>{item.available ? config.availableLabel : config.unavailableLabel}</Badge></Group>
                        <Title order={4}>{item.name}</Title>
                        <Text size="sm" c="dimmed" mih={42}>{item.description}</Text>
                        {config.hasPrice && <Group align="baseline" gap={6}><Title order={3}>{formatPrice(item.price)}</Title>{item.price > 0 && <Text size="xs" c="dimmed">/ {item.unit}</Text>}</Group>}
                        {config.metadataFields.some(field => item.metadata?.[field.key]) && <Stack gap={4}>
                            <Text size="xs" fw={700} c="dimmed">{config.metadataHeading}</Text>
                            {config.metadataFields.map(field => {
                                const value = item.metadata?.[field.key];
                                return value ? <Text key={field.key} size="xs"><strong>{field.label}:</strong> {value}</Text> : null;
                            })}
                        </Stack>}
                        <Divider/>
                        <Group justify="space-between">
                            <Button variant="light" onClick={() => {setSelected(item); detailModal.open();}}>{t`View Detail`}</Button>
                            <WriteAccess><Group gap={6}>
                                <ActionIcon variant="subtle" color="blue" aria-label={t`Edit item`} onClick={() => openEdit(item)}><IconEdit size={17}/></ActionIcon>
                                <ActionIcon variant="subtle" color="red" aria-label={t`Delete item`} onClick={() => void removeItem(item)} loading={deleteMutation.isPending}><IconTrash size={17}/></ActionIcon>
                            </Group></WriteAccess>
                        </Group>
                    </Stack>
                </Card>)}
            </SimpleGrid>
            <AppModal opened={opened} onClose={modal.close} heading={editing ? t`Edit catalog` : t`Add catalog`} centered>
                <Stack>
                    <TextInput label={config.nameLabel} value={form.name} onChange={event => setForm({...form, name: event.currentTarget.value})} required/>
                    <TextInput label={config.categoryLabel} value={form.category ?? ""} onChange={event => setForm({...form, category: event.currentTarget.value})}/>
                    <Textarea label={config.descriptionLabel} value={form.description ?? ""} onChange={event => setForm({...form, description: event.currentTarget.value})}/>
                    {config.hasPrice && <>
                        <NumberInput label={t`Price (IDR); enter 0 for consultation`} min={0} value={form.price} onChange={value => setForm({...form, price: Number(value) || 0})} thousandSeparator="." decimalSeparator=","/>
                        <TextInput label={t`Price unit`} placeholder={t`hour / item / package / project`} value={form.unit} onChange={event => setForm({...form, unit: event.currentTarget.value})}/>
                    </>}
                    <Textarea label={config.detailsLabel} value={form.details ?? ""} onChange={event => setForm({...form, details: event.currentTarget.value})} minRows={3}/>
                    <Text fw={700} size="sm">{config.metadataHeading}</Text>
                    {config.metadataFields.map(field => <TextInput
                        key={field.key}
                        label={field.label}
                        value={String(form.metadata[field.key] ?? "")}
                        onChange={event => setForm({...form, metadata: {...form.metadata, [field.key]: event.currentTarget.value}})}
                    />)}
                    <FileInput label={t`Card image`} description={t`JPG, PNG, or WebP; maximum 5 MB`} accept="image/jpeg,image/png,image/webp" value={form.image} onChange={image => setForm({...form, image})} clearable/>
                    {editing?.image_url && !form.image && <Image src={editing.image_url} alt={editing.name} h={160} fit="cover" radius="sm"/>}
                    <Switch label={config.switchLabel} checked={form.available} onChange={event => setForm({...form, available: event.currentTarget.checked})}/>
                    <ModalFooter><Group justify="flex-end"><Button variant="default" onClick={modal.close}>{t`Cancel`}</Button><Button onClick={() => void saveItem()} loading={saveMutation.isPending}>{t`Save`}</Button></Group></ModalFooter>
                </Stack>
            </AppModal>
            <AppModal opened={detailOpened} onClose={detailModal.close} heading={selected?.name || t`Detail`} centered>
                {selected && <Stack>
                    {selected.image_url && <Image src={selected.image_url} alt={selected.name} mah={360} fit="contain"/>}
                    <Group justify="space-between"><Badge>{selected.category || config.itemLabel}</Badge><Badge color={selected.available ? "green" : "red"}>{selected.available ? config.availableLabel : config.unavailableLabel}</Badge></Group>
                    <Text>{selected.description}</Text>
                    {config.hasPrice && <Title order={3}>{formatPrice(selected.price)}{selected.price > 0 ? ` / ${selected.unit}` : ""}</Title>}
                    <Text fw={700} size="sm">{config.metadataHeading}</Text>
                    {config.metadataFields.map(field => {
                        const value = selected.metadata?.[field.key];
                        return value ? <Text key={field.key} size="sm"><strong>{field.label}:</strong> {value}</Text> : null;
                    })}
                    <Text size="sm" c="dimmed">{selected.details}</Text>
                    <Button component="a" href={`https://wa.me/?text=${encodeURIComponent(`${config.whatsappText}\nItem: ${selected.name}`)}`} target="_blank" rel="noreferrer" color="green" leftSection={<IconBrandWhatsapp size={17}/>}>{config.detailAction}</Button>
                </Stack>}
            </AppModal>
        </Stack>
    </PageBody>;
}
