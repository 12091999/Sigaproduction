import {useMemo, useState, type ReactNode} from "react";
import {
    ActionIcon, Badge, Button, Card, Divider, FileInput, Group, Image, NumberInput,
    SimpleGrid, Skeleton, Stack, Switch, Text, TextInput, Textarea, Title,
} from "@mantine/core";
import {useDisclosure} from "@mantine/hooks";
import {IconBook, IconBrandWhatsapp, IconCalendarEvent, IconEdit, IconMusic, IconPlus, IconSettings, IconShirt, IconTrash} from "@tabler/icons-react";
import {useParams} from "react-router";
import {isAxiosError} from "axios";
import {t} from "@lingui/core/macro";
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
        title: t`Studio Music`, subtitle: t`Studio rental Rehearsal Music team Artist management`,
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
        title: t`Sigapro EO`, subtitle: t`Event planning Event property Brand activation Production`,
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
        title: t`Sigamerch`, subtitle: t`Apparel Music merchandise Custom bundles`,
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
        "sigma-bwx": {
        title: "SIGMA BWX", subtitle: "Sound system Lighting Stage rigging Multimedia",
        intro: "Manage professional audio, lighting, stage rigging, LED screen, and technical production packages.",
        catalogHeading: "SIGMA BWX technical production", metadataHeading: "Technical specifications",
        itemLabel: "Production package", addLabel: "Add production package", nameLabel: "Package name", categoryLabel: "Technical category",
        descriptionLabel: "Package summary", detailsLabel: "Technical specifications",
        switchLabel: "Available to order", availableLabel: "Available", unavailableLabel: "Unavailable",
        headerAction: "Consult technical production", detailAction: "Ask about this package", hasPrice: true,
        metadataFields: [
            {key: "equipment_type", label: "Equipment type"}, {key: "power_capacity", label: "Power & capacity"},
            {key: "crew", label: "Technical crew"},
        ],
        icon: <IconSettings size={26}/>, whatsappText: "Halo CV. SIGAPRODUCTION, saya ingin konsultasi kebutuhan teknis SIGMA BWX.",
    },
    "area-tiga": {
        title: t`Area Tiga`, subtitle: t`Music encyclopedia Articles Artists Genres References`,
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

const defaultCatalogItems: Partial<Record<ServiceCatalogCategory, ServiceCatalogItem[]>> = {
    "area-tiga": [
        {
            id: "default-area-1",
            organizer_id: 2,
            service_category: "area-tiga",
            name: "Sejarah & Perkembangan Skena Musik Independen Banyuwangi",
            category: "Music History & Scene",
            description: "Ulasan mendalam perjalanan komunitas musik independen, kolektif kreatif, dan festival lokal di Banyuwangi.",
            price: 0,
            unit: "artikel",
            available: true,
            details: "Membahas evolusi ruang pertunjukan alternatif, kolaborasi musisi daerah, hingga ekosistem produksi musik modern di ujung timur Jawa.",
            image_url: "/images/backgrounds/nightlife-bg.jpg",
            metadata: {
                content_type: "Artikel & Arsip Skena",
                author: "Tim Redaksi Area Tiga — CV. SIGAPRODUCTION",
                genre: "Indie / Rock / Eksperimental",
                references: "Arsip Kolektif Musik Banyuwangi & Wawancara Musisi Lokal",
            },
        },
        {
            id: "default-area-2",
            organizer_id: 2,
            service_category: "area-tiga",
            name: "Panduan Teknis Stage Plot & Input List untuk Musisi Panggung",
            category: "Music Reference",
            description: "Referensi praktis penyusunan stage plot, technical rider, dan komunikasi dengan FOH sound engineer.",
            price: 0,
            unit: "panduan",
            available: true,
            details: "Dilengkapi contoh tata letak instrumen, pembagian channel mixer, kebutuhan monitor panggung, serta standar pengecekan suara (soundcheck).",
            image_url: "/images/backgrounds/nightlife-bg.jpg",
            metadata: {
                content_type: "Panduan & Terminologi Teknis",
                author: "Divisi Audio & Produksi CV. SIGAPRODUCTION",
                genre: "Live Sound & Stage Production",
                references: "Standar Operasional Produksi Panggung SIGMA BWX",
            },
        },
    ],
    "sigma-bwx": [
        {
            id: "default-sigma-1",
            organizer_id: 2,
            service_category: "sigma-bwx",
            name: "Paket Sound System Line Array & FOH Concert",
            category: "Sound System",
            description: "Sewa sistem tata suara profesional outdoor/indoor lengkap dengan digital mixer FOH & monitor panggung.",
            price: 6500000,
            unit: "hari",
            available: true,
            details: "Mencakup line array speaker, subwoofer, stage monitor, digital console, mikrofon instrumen, serta kru sound engineer.",
            image_url: "/images/backgrounds/nightlife-bg.jpg",
            metadata: {
                equipment_type: "Line Array Sound System + Digital FOH",
                power_capacity: "10.000 - 30.000 Watt",
                crew: "FOH Engineer, Monitor Tech & Crew",
            },
        },
        {
            id: "default-sigma-2",
            organizer_id: 2,
            service_category: "sigma-bwx",
            name: "Paket Lighting Show, Stage Rigging & LED Videotron",
            category: "Lighting & Stage",
            description: "Tata cahaya panggung dinamis (Beam, Par LED, Smoke) beserta rigging dan layar LED backdrop acara.",
            price: 8500000,
            unit: "paket",
            available: true,
            details: "Termasuk moving head beam, par LED RGBW, DMX controller, struktur rigging aluminium, dan operator visual/lighting.",
            image_url: "/images/backgrounds/nightlife-bg.jpg",
            metadata: {
                equipment_type: "Beam Moving Head, Par LED & Videotron",
                power_capacity: "Disesuaikan skala panggung",
                crew: "Lighting Designer, Visual & Rigging Crew",
            },
        },
    ],
    sigamerch: [
        {
            id: "default-merch-1",
            organizer_id: 2,
            service_category: "sigamerch",
            name: "Custom Kaos Band & Event (Cotton Combed 24s)",
            category: "Apparel",
            description: "Produksi kaos official merchandise band, panitia event, dan komunitas dengan sablon plastisol/DTF presisi.",
            price: 85000,
            unit: "pcs",
            available: true,
            details: "Bahan Cotton Combed 24s/30s adem, jahitan rantai standar distro, bebas custom desain depan & belakang.",
            image_url: "/images/backgrounds/nightlife-bg.jpg",
            metadata: {
                material: "100% Cotton Combed 24s / 30s",
                sizes: "S, M, L, XL, XXL",
                colors: "Hitam, Putih, Navy & Custom",
                minimum_order: "12 pcs",
            },
        },
        {
            id: "default-merch-2",
            organizer_id: 2,
            service_category: "sigamerch",
            name: "Bundle Merchandise Festival (Tote Bag + Lanyard + Sticker)",
            category: "Custom Bundle",
            description: "Paket lengkap merchandise VIP penonton konser, seminar, dan kebutuhan branding perusahaan.",
            price: 65000,
            unit: "paket",
            available: true,
            details: "Berisi tote bag kanvas/blacu sablon, lanyard printing 2 sisi dengan kait besi, serta set stiker vinyl.",
            image_url: "/images/backgrounds/nightlife-bg.jpg",
            metadata: {
                material: "Kanvas Premium + Tissue Lanyard",
                sizes: "All Size / Custom",
                colors: "Full Color Printing",
                minimum_order: "25 paket",
            },
        },
    ],
    "sigapro-eo": [
        {
            id: "default-eo-1",
            organizer_id: 2,
            service_category: "sigapro-eo",
            name: "Paket Konser Musik & Festival",
            category: "Event Organizer",
            description: "Perencanaan konsep acara, perizinan, stage management, talent handling, hingga eksekusi hari-H.",
            price: 15000000,
            unit: "event",
            available: true,
            details: "Mencakup tim produksi penuh, rundown acara, koordinasi vendor, keamanan, dan manajemen tiket.",
            image_url: "/images/backgrounds/nightlife-bg.jpg",
            metadata: {
                service_type: "Full Event Production",
                event_scale: "500 - 5.000+ penonton",
                deliverables: "Konsep, Perizinan, Stage & Show Management",
            },
        },
        {
            id: "default-eo-2",
            organizer_id: 2,
            service_category: "sigapro-eo",
            name: "Paket Brand Activation & Gathering",
            category: "Brand Activation",
            description: "Penyelenggaraan event promosi produk, booth pameran, sampling, dan corporate gathering.",
            price: 7500000,
            unit: "paket",
            available: true,
            details: "Termasuk desain booth/properti event, MC & talent, dokumentasi foto/video, serta laporan aktivasi.",
            image_url: "/images/backgrounds/nightlife-bg.jpg",
            metadata: {
                service_type: "Activation & Corporate Event",
                event_scale: "100 - 1.000 peserta",
                deliverables: "Properti Booth, MC, Dokumentasi & Aktivasi",
            },
        },
    ],
    "studio-music": [
        {
            id: "default-studio-1",
            organizer_id: 2,
            service_category: "studio-music",
            name: "Studio Latihan Band (Reguler)",
            category: "Rehearsal Room",
            description: "Sewa ruang latihan band full AC dengan akustik kedap suara dan perlengkapan standar panggung.",
            price: 75000,
            unit: "jam",
            available: true,
            details: "Termasuk drum akustik, 2 ampli gitar, 1 ampli bass, keyboard, 2 mikrofon vokal, dan mixer.",
            image_url: "/images/backgrounds/nightlife-bg.jpg",
            metadata: {
                service_type: "Studio Rental / Rehearsal",
                duration: "Minimal 1 jam",
                capacity: "Maksimal 8 orang",
                equipment: "Full Band Set + PA System",
            },
        },
        {
            id: "default-studio-2",
            organizer_id: 2,
            service_category: "studio-music",
            name: "Paket Recording & Mixing Mastering",
            category: "Recording Studio",
            description: "Rekaman multitrack profesional lengkap dengan editing, mixing, dan mastering siap rilis digital.",
            price: 500000,
            unit: "shift (6 jam)",
            available: true,
            details: "Didampingi sound engineer berpengalaman, hasil master format WAV & MP3 siap upload Spotify/YouTube.",
            image_url: "/images/backgrounds/nightlife-bg.jpg",
            metadata: {
                service_type: "Audio Recording & Production",
                duration: "6 jam per shift",
                capacity: "Solo / Full Band",
                equipment: "Condenser Mic, Audio Interface, DAW Pro",
            },
        },
    ],
};

type ServiceForm = Omit<ServiceCatalogPayload, "image"> & {image: File | null; metadata: Record<string, string | number | null>};
const blankForm = (category: ServiceCatalogCategory): ServiceForm => ({
    name: "", category: "", description: "", price: 0, unit: "paket", available: true, details: "", image: null,
    metadata: Object.fromEntries(configs[category].metadataFields.map(field => [field.key, ""])),
});
const formatPrice = (price: number) => price > 0 ? `Rp${price.toLocaleString("id-ID")}` : t`Konsultasi`;
const getSaveErrorMessage = (error: unknown) => {
    if (!isAxiosError(error)) return error instanceof Error ? error.message : t`Unknown error`;

    const responseData = error.response?.data;
    if (typeof responseData === "string") return responseData;
    if (typeof responseData?.message === "string") return responseData.message;
    return error.message;
};

export default function ServiceCategory() {
    const {organizerId, serviceCategory} = useParams();
    const slug = (serviceCategory ?? "studio-music") as ServiceCatalogCategory;
    const config = configs[slug];
    const {isReadOnly} = useAccess();
    const {data, isLoading, isError} = useGetOrganizerServiceCatalog(organizerId, slug);
    const saveMutation = useSaveOrganizerServiceCatalogItem();
    const deleteMutation = useDeleteOrganizerServiceCatalogItem();
    const apiItems = data?.data ?? [];
    const items = isError ? [] : apiItems.length > 0 ? apiItems : (defaultCatalogItems[slug] ?? []);
    const [selected, setSelected] = useState<ServiceCatalogItem | null>(null);
    const [editing, setEditing] = useState<ServiceCatalogItem | null>(null);
    const [opened, modal] = useDisclosure(false);
    const [detailOpened, detailModal] = useDisclosure(false);
    const [form, setForm] = useState<ServiceForm>(() => blankForm(slug));
    const whatsappUrl = useMemo(() => `https://wa.me/?text=${encodeURIComponent(config?.whatsappText ?? "")}`, [config?.whatsappText]);

    if (!config) return <PageBody><PageTitle>{t`Service category not found`}</PageTitle></PageBody>;

    const openCreate = () => {setEditing(null); setForm(blankForm(slug)); modal.open();};
    const openEdit = (item: ServiceCatalogItem) => { const isDefault = String(item.id).startsWith("default-");
        setEditing(isDefault ? null : item);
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
        } catch (error) {
            showError(<>{t`Could not save the catalog item`}: {getSaveErrorMessage(error)}</>);
        }
    };
    const removeItem = async (item: ServiceCatalogItem) => {
        if (!organizerId || !item.id || String(item.id).startsWith("default-")) return;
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
