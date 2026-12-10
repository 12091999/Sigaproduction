import { Card, Group, Stack, Text, ThemeIcon, Title } from "@mantine/core";
import { IconSettings } from "@tabler/icons-react";
import { PageBody } from "../../../common/PageBody";
import { PageTitle } from "../../../common/PageTitle";

export default function SigmaBwx() {
    return (
        <PageBody>
            <Stack gap="lg">
                <div>
                    <Text size="xs" fw={700} c="dimmed" tt="uppercase" lts={1.2}>
                        CV.SIGAPRODUCTION / SERVICES
                    </Text>
                    <PageTitle subheading="Ruang pengelolaan kategori layanan SIGMA BWX.">
                        SIGMA BWX
                    </PageTitle>
                </div>
                <Card withBorder radius="md" p="xl">
                    <Group align="flex-start" wrap="nowrap">
                        <ThemeIcon size={46} radius="md" variant="light" color="blue">
                            <IconSettings size={24} />
                        </ThemeIcon>
                        <Stack gap={4}>
                            <Title order={4}>Pengelolaan SIGMA BWX</Title>
                            <Text size="sm" c="dimmed">
                                Halaman SIGMA BWX dipertahankan seperti kategori layanan yang sudah ada.
                                Katalog empat layanan baru dikelola secara terpisah.
                            </Text>
                        </Stack>
                    </Group>
                </Card>
            </Stack>
        </PageBody>
    );
}
