package model

import (
	"github.com/glebarez/sqlite"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
	"gorm.io/gorm"
	"testing"
)

func TestLegacyVendorNamesKeepIDsAndStoredMetadata(t *testing.T) {
	db, err := gorm.Open(sqlite.Open(":memory:"), &gorm.Config{})
	require.NoError(t, err)
	sqlDB, err := db.DB()
	require.NoError(t, err)
	defer sqlDB.Close()
	require.NoError(t, db.AutoMigrate(&Vendor{}))
	original := Vendor{Name: "\u5b57\u8282\u8df3\u52a8", Description: "Customer-authored metadata", Status: 1}
	require.NoError(t, db.Create(&original).Error)
	var displayed Vendor
	require.NoError(t, db.First(&displayed, original.Id).Error)
	assert.Equal(t, original.Id, displayed.Id)
	assert.Equal(t, "ByteDance", displayed.Name)
	assert.Equal(t, original.Description, displayed.Description)
	var storedName string
	require.NoError(t, db.Model(&Vendor{}).Where("id = ?", original.Id).Pluck("name", &storedName).Error)
	assert.Equal(t, original.Name, storedName)
	assert.Contains(t, vendorNameAliases("ByteDance", true), original.Name)
	assert.Contains(t, vendorNameAliases("Byte", false), original.Name)
	assert.NotContains(t, vendorNameAliases("Byte", true), original.Name)
}
