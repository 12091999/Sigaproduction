import {api} from "./client.ts";
import {GenericDataResponse, IdParam} from "../types.ts";

export type ServiceCatalogCategory = "studio-music" | "sigapro-eo" | "sigamerch" | "sigma-bwx" | "area-tiga";

export type ServiceCatalogItem = {
    id: IdParam;
    organizer_id: IdParam;
    service_category: ServiceCatalogCategory;
    name: string;
    category: string | null;
    description: string | null;
    price: number;
    unit: string;
    available: boolean;
    details: string | null;
    image_url: string | null;
    metadata: Record<string, string | number | null>;
};

export type ServiceCatalogPayload = Omit<ServiceCatalogItem, "id" | "organizer_id" | "service_category" | "image_url"> & {
    image?: File | null;
};

const pathFor = (organizerId: IdParam, category: ServiceCatalogCategory) =>
    `organizers/${organizerId}/services/${category}`;

export const serviceCatalogClient = {
        all: async (organizerId: IdParam, category: ServiceCatalogCategory): Promise<GenericDataResponse<ServiceCatalogItem[]>> => {
        try {
            const response = await api.get<GenericDataResponse<ServiceCatalogItem[]>>(pathFor(organizerId, category));
            return response.data;
        } catch (error) {
            console.warn(`Fallback data dipakai untuk ${category}:`, error);
            // Ganti `DEFAULT_SERVICES` dengan nama variabel objek default di file tempat kamu menemukan "studio-music" tadi
            return {
                data: [], // atau DEFAULT_SERVICES[category] ?? []
            };
        }
    },


    save: async (organizerId: IdParam, category: ServiceCatalogCategory, payload: ServiceCatalogPayload, itemId?: IdParam) => {
        const form = new FormData();
        Object.entries(payload).forEach(([key, value]) => {
            if (key === "metadata" && value && typeof value === "object") {
                Object.entries(value).forEach(([metadataKey, metadataValue]) => {
                    form.append(`metadata[${metadataKey}]`, String(metadataValue ?? ""));
                });
                return;
            }
            if (value !== null && value !== undefined && key !== "image") {
                form.append(key, key === "available" ? (value ? "1" : "0") : String(value));
            }
        });
        if (payload.image) form.append("image", payload.image);

        const path = pathFor(organizerId, category) + (itemId ? `/${itemId}` : "");
        const response = await api.post<GenericDataResponse<ServiceCatalogItem>>(path, form, {
            headers: {"Content-Type": "multipart/form-data"},
        });
        return response.data;
    },

    delete: async (organizerId: IdParam, category: ServiceCatalogCategory, itemId: IdParam) => {
        await api.delete(`${pathFor(organizerId, category)}/${itemId}`);
    },
};
